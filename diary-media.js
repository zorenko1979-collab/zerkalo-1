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
      const req = indexedDB.open(window.ZerkaloStorage.dbName(DB), 1);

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
      let tx, req;

      try {
        tx = db.transaction(STORE, mode);
        req = action(tx.objectStore(STORE));

      } catch (error) {
        db.close();
        reject(error);
        return;
      }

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
  box.id = 'diaryMediaBox';

  const choose = document.createElement('button');
  choose.type = 'button';
  choose.id = 'diaryAttach';
  choose.setAttribute('aria-label', 'Прикрепить фото или видео');
  choose.textContent = 'Вложить';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*,video/*';
  fileInput.style.display = 'none';

  const preview = document.createElement('div');
  preview.id = 'diaryMediaPreview';
  preview.hidden = true;

  const previewMedia = document.createElement('div');

  const removeDraft = document.createElement('button');
  removeDraft.type = 'button';
  removeDraft.textContent = 'Убрать вложение';

  preview.append(previewMedia, removeDraft);
  box.append(choose, fileInput, preview);
  text.after(box);

  function mediaElement(blob, url, small = false) {
    const isVideo = blob.type.startsWith('video/');

    const node = document.createElement(
      isVideo ? 'video' : 'img'
    );

    if (isVideo) {
      node.controls = true;
      node.playsInline = true;
      node.preload = 'metadata';

    } else {
      node.alt = 'Фото дневника';
      if (!small) node.loading = 'lazy';
    }

    node.style.cssText =
      'display:block;width:100%;max-height:' +
      (small ? '250px' : '400px') +
      ';object-fit:contain;border-radius:12px;margin:10px 0;';

    node.src = url;

    return node;
  }

  function clearDraft() {
    draft = null;

    previewMedia.querySelector('video')?.pause();
    previewMedia.replaceChildren();

    if (previewUrl) URL.revokeObjectURL(previewUrl);

    previewUrl = null;
    preview.hidden = true;
    fileInput.value = '';
    choose.textContent = 'Вложить';
  }

  choose.onclick = () => fileInput.click();

  removeDraft.onclick = clearDraft;

  fileInput.onchange = () => {
    const file = fileInput.files[0];

    if (!file) return;

    const isVideo = file.type.startsWith('video/');

    if (!isVideo && !file.type.startsWith('image/')) {
      alert('Выбери фотографию или видео.');
      fileInput.value = '';
      return;
    }

    const max = isVideo ? 100 : 20;

    if (file.size > max * 1024 * 1024) {
      alert('Файл слишком большой. Максимум ' + max + ' МБ.');
      fileInput.value = '';
      return;
    }

    clearDraft();

    draft = file;
    previewUrl = URL.createObjectURL(file);

    previewMedia.append(
      mediaElement(file, previewUrl, true)
    );

    preview.hidden = false;
    choose.textContent = 'Заменить';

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
    if (id) {
      await operation(
        'readwrite',
        store => store.delete(id)
      );
    }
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

    for (const host of list.querySelectorAll('[data-photo-id]')) {
      if (version !== renderVersion) return;

      host.textContent = 'Загрузка файла…';

      try {
        const item = await operation(
          'readonly',
          store => store.get(host.dataset.photoId)
        );

        if (version !== renderVersion || !host.isConnected) {
          return;
        }

        if (!item || !item.blob) {
          host.textContent = 'Файл не найден на устройстве.';
          continue;
        }

        const url = URL.createObjectURL(item.blob);
        urls.add(url);

        const node = mediaElement(item.blob, url);

        const download = document.createElement('a');
        download.href = url;
        download.download = item.name || 'media';

        download.textContent = item.blob.type.startsWith('video/')
          ? 'Скачать видео'
          : 'Скачать фото';

        download.style.color = 'inherit';

        host.replaceChildren(node, download);

      } catch (error) {
        if (version === renderVersion && host.isConnected) {
          host.textContent = 'Не удалось открыть файл.';
        }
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

