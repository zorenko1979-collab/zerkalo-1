(() => {
  const $ = id => document.getElementById(id);

  const text = $('input');
  const list = $('entries');

  if (!text || !list) return;

  const DB = 'zerkalo_diary_media';
  const STORE = 'photos';

  let draft = null;
  let previewUrl = null;
  let renderVersion = 0;

  const urls = new Set();

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);

      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) {
          req.result.createObjectStore(STORE, {
            keyPath: 'id'
          });
        }
      };

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(
        new Error('Хранилище занято')
      );
    });
  }

  async function operation(mode, action) {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = action(tx.objectStore(STORE));

      tx.oncomplete = () => {
        db.close();
        resolve(req.result);
      };

      tx.onabort = tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Ошибка хранилища'));
      };
    });
  }

  const box = document.createElement('div');

  const choose = document.createElement('button');
  choose.type = 'button';
  choose.textContent = '📷 Добавить фото';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.style.display = 'none';

  const preview = document.createElement('div');
  preview.hidden = true;

  const img = document.createElement('img');
  img.alt = 'Выбранное фото';

  img.style.cssText =
    'display:block;width:100%;max-height:250px;object-fit:contain;border-radius:12px;margin:10px 0;';

  const removeDraft = document.createElement('button');
  removeDraft.type = 'button';
  removeDraft.textContent = 'Убрать фото';

  preview.append(img, removeDraft);
  box.append(choose, fileInput, preview);

  text.after(box);

  function clearDraft() {
    draft = null;

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }

    img.removeAttribute('src');
    preview.hidden = true;
    fileInput.value = '';
    choose.textContent = '📷 Добавить фото';
  }

  choose.onclick = () => fileInput.click();
  removeDraft.onclick = clearDraft;

  fileInput.onchange = () => {
    const file = fileInput.files[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Выбери изображение.');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      alert('Фото слишком большое. Максимум 20 МБ.');
      return;
    }

    clearDraft();

    draft = file;
    previewUrl = URL.createObjectURL(file);
    img.src = previewUrl;

    preview.hidden = false;
    choose.textContent = '📷 Выбрать другое фото';

    text.style.display = 'block';
    $('actions').style.display = 'grid';
  };

  async function saveDraft() {
    if (!draft) return null;

    const id = crypto.randomUUID();

    await operation('readwrite', store => store.put({
      id,
      blob: draft,
      name: draft.name,
      created: Date.now()
    }));

    return id;
  }

  async function remove(id) {
    if (!id) return;

    await operation(
      'readwrite',
      store => store.delete(id)
    );
  }

  function setBusy(value) {
    choose.disabled = value;
    removeDraft.disabled = value;
    fileInput.disabled = value;
  }

  async function renderPhotos() {
    const version = ++renderVersion;

    for (const url of urls) {
      URL.revokeObjectURL(url);
    }

    urls.clear();

    const hosts = list.querySelectorAll('[data-photo-id]');

    for (const host of hosts) {
      if (version !== renderVersion) return;

      host.textContent = 'Загрузка фото…';

      try {
        const item = await operation(
          'readonly',
          store => store.get(host.dataset.photoId)
        );

        if (version !== renderVersion || !host.isConnected) {
          return;
        }

        if (!item || !item.blob) {
          host.textContent = 'Фото не найдено на устройстве.';
          continue;
        }

        const url = URL.createObjectURL(item.blob);
        urls.add(url);

        const photo = document.createElement('img');
        photo.src = url;
        photo.alt = 'Фото дневника';
        photo.loading = 'lazy';

        photo.style.cssText =
          'display:block;width:100%;max-height:400px;object-fit:contain;border-radius:12px;margin:10px 0;';

        const download = document.createElement('a');
        download.href = url;
        download.download = item.name || 'photo';
        download.textContent = 'Скачать фото';
        download.style.color = 'inherit';

        host.replaceChildren(photo, download);

      } catch (error) {
        host.textContent = 'Не удалось открыть фото.';
      }
    }
  }

  window.ZerkaloDiaryMedia = {
    hasDraft: () => Boolean(draft),
    saveDraft,
    clearDraft,
    remove,
    setBusy,
    renderPhotos
  };

  new MutationObserver(renderPhotos).observe(list, {
    childList: true
  });

  renderPhotos();
})();
