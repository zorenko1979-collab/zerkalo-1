(() => {
  const list = document.getElementById('entries');
  if (!list) return;

  const running = new Set();

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('zerkalo_diary_media', 1);

      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('photos')) {
          req.result.createObjectStore('photos', {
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

  async function record(id, analysis) {
    const db = await openDB();
    const write = typeof analysis === 'string';

    return new Promise((resolve, reject) => {
      let item;

      const tx = db.transaction(
        'photos',
        write ? 'readwrite' : 'readonly'
      );

      const store = tx.objectStore('photos');
      const req = store.get(id);

      req.onsuccess = () => {
        item = req.result;

        if (write && item) {
          item.analysis = analysis;
          item.analysisAt = Date.now();
          store.put(item);
        }
      };

      tx.oncomplete = () => {
        db.close();
        resolve(item);
      };

      tx.onabort = tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Ошибка хранилища'));
      };
    });
  }

  async function jpeg(blob) {
    const url = URL.createObjectURL(blob);

    try {
      const img = new Image();

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(
          new Error('Не удалось прочитать фото')
        );
        img.src = url;
      });

      const scale = Math.min(
        1,
        1280 / Math.max(img.naturalWidth, img.naturalHeight)
      );

      const canvas = document.createElement('canvas');

      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));

      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      let data = canvas.toDataURL('image/jpeg', 0.8);

      if (data.length > 1900000) {
        data = canvas.toDataURL('image/jpeg', 0.5);
      }

      if (data.length > 1900000 ||
          !data.startsWith('data:image/jpeg;base64,')) {
        throw new Error('Не удалось подготовить фото');
      }

      return data;

    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function paint(id, analysis, status) {
    for (const host of list.querySelectorAll('[data-photo-id]')) {
      if (host.dataset.photoId !== id) continue;

      const box = host.querySelector('[data-photo-analysis]');
      if (!box) continue;

      const btn = box.querySelector('button');
      btn.disabled = running.has(id);

      if (analysis !== undefined) {
        box.querySelector('.photo-ai-result').textContent =
          analysis ? 'Наблюдение ИИ: ' + analysis : '';

        btn.textContent = analysis
          ? 'Повторить анализ фото'
          : 'Проанализировать фото';
      }

      if (status !== undefined) {
        box.querySelector('.photo-ai-status').textContent = status;
      }
    }
  }

  async function analyse(id) {
    if (running.has(id)) return;

    if (!confirm(
      'Передать уменьшенную копию выбранного фото в OpenAI для анализа? Это платный запрос. Оригинал не изменится, описание будет сохранено на этом устройстве.'
    )) return;

    running.add(id);
    paint(id, undefined, 'ЗЕРКАЛО рассматривает фото…');

    let analysis;
    let status = '';

    try {
      const item = await record(id);

      if (!item ||
          !item.blob ||
          !item.blob.type.startsWith('image/')) {
        throw new Error('Фото не найдено');
      }

      const image = await jpeg(item.blob);

      const body = JSON.stringify({
        image,
        consent: true
      });

      const request = code => fetch('/api/chat/photo', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          ...(code ? {
            'X-Zerkalo-Access-Code': code
          } : {})
        },
        body
      });

      let response = await request('');

      if (response.status === 401) {
        const code = (
          prompt('Введи код доступа ЗЕРКАЛА') || ''
        ).trim();

        if (!code) throw new Error('Анализ отменён');

        response = await request(code);
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || 'Сервис не ответил');
      }

      if (typeof data.analysis !== 'string' ||
          !data.analysis.trim()) {
        throw new Error('Ответ не получен');
      }

      analysis = data.analysis.trim();

      const saved = await record(id, analysis);

      status = saved
        ? 'Наблюдение сохранено'
        : 'Запись уже удалена';

    } catch (error) {
      status = analysis
        ? 'Не удалось сохранить наблюдение: ' + error.message
        : error.message;

    } finally {
      running.delete(id);
      paint(id, analysis, status);
    }
  }

  function mount() {
    for (const host of list.querySelectorAll('[data-photo-id]')) {

      if (!host.querySelector('img') ||
          host.querySelector('[data-photo-analysis]')) continue;

      const id = host.dataset.photoId;

      const box = document.createElement('div');
      box.dataset.photoAnalysis = '';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Проанализировать фото';

      const result = document.createElement('div');
      result.className = 'photo-ai-result';

      result.style.cssText =
        'white-space:pre-wrap;line-height:1.5;margin-top:8px;';

      const status = document.createElement('div');
      status.className = 'small photo-ai-status';

      const discuss = document.createElement('button');
      discuss.type = 'button';
      discuss.textContent = 'Обсудить с Собеседником';
      discuss.style.marginTop = '6px';
      discuss.onclick = async () => {
        if (!window.ZerkaloChatPhoto) return;
        discuss.disabled = true;
        try {
          const item = await record(id);
          if (!item?.blob?.type?.startsWith('image/')) {
            throw new Error('Фото не найдено');
          }
          window.ZerkaloChatPhoto.attachDiary(item.blob);
        } catch(error) {
          status.textContent = error.message || 'Не удалось выбрать фото';
        } finally {
          discuss.disabled = false;
        }
      };
      box.append(btn, discuss, result, status);
      host.append(box);

      btn.onclick = () => analyse(id);
      btn.disabled = running.has(id);

      if (running.has(id)) {
        status.textContent = 'ЗЕРКАЛО рассматривает фото…';
      }

      record(id).then(item => {
        if (box.isConnected &&
            !running.has(id) &&
            item?.analysis) {
          paint(id, item.analysis, '');
        }
      }).catch(() => {});
    }
  }
window.ZerkaloPhotoAnalysis = {
  prepareImage: jpeg,
  getDescription: async id => {
    if (document.getElementById('diaryAccess')?.checked !== true) {
      return '';
    }

    try {
      const item = await record(id);

      return typeof item?.analysis === 'string'
        ? item.analysis
        : '';

    } catch (_) {
      return '';
    }
  }
};
  new MutationObserver(mount).observe(list, {
    childList: true,
    subtree: true
  });

  mount();
})();
