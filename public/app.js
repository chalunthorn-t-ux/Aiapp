(() => {
  'use strict';

  const STORAGE_KEY = 'productCountHistory';

  // ----- Elements -----
  const cameraInput = document.getElementById('cameraInput');
  const btnOpenCamera = document.getElementById('btnOpenCamera');
  const btnRetake = document.getElementById('btnRetake');
  const btnAnalyze = document.getElementById('btnAnalyze');
  const btnDone = document.getElementById('btnDone');
  const btnErrorRetry = document.getElementById('btnErrorRetry');

  const stageIdle = document.getElementById('stage-idle');
  const stagePreview = document.getElementById('stage-preview');
  const stageLoading = document.getElementById('stage-loading');
  const stageError = document.getElementById('stage-error');
  const stageResult = document.getElementById('stage-result');

  const previewImg = document.getElementById('previewImg');
  const errorText = document.getElementById('errorText');

  const resultTotalNum = document.getElementById('resultTotalNum');
  const resultList = document.getElementById('resultList');
  const resultNote = document.getElementById('resultNote');

  const viewCamera = document.getElementById('view-camera');
  const viewHistory = document.getElementById('view-history');
  const navCamera = document.getElementById('navCamera');
  const navHistory = document.getElementById('navHistory');

  const historyList = document.getElementById('historyList');
  const historyEmpty = document.getElementById('historyEmpty');
  const btnClearHistory = document.getElementById('btnClearHistory');

  const historyModal = document.getElementById('historyModal');
  const btnCloseModal = document.getElementById('btnCloseModal');
  const modalImg = document.getElementById('modalImg');
  const modalDate = document.getElementById('modalDate');
  const modalTotalNum = document.getElementById('modalTotalNum');
  const modalList = document.getElementById('modalList');
  const btnDeleteEntry = document.getElementById('btnDeleteEntry');

  const toast = document.getElementById('toast');

  let currentUploadDataUrl = null; // resized image sent to the API
  let currentThumbDataUrl = null;  // small thumbnail saved in history
  let currentResult = null;
  let openEntryId = null;

  // ----- Helpers -----
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 2200);
  }

  function setStage(stage) {
    [stageIdle, stagePreview, stageLoading, stageError, stageResult].forEach(s => s.classList.add('hidden'));
    stage.classList.remove('hidden');
  }

  function switchView(name) {
    const isCamera = name === 'camera';
    viewCamera.classList.toggle('hidden', !isCamera);
    viewHistory.classList.toggle('hidden', isCamera);
    navCamera.classList.toggle('is-active', isCamera);
    navHistory.classList.toggle('is-active', !isCamera);
    if (!isCamera) renderHistory();
  }

  function resizeImageFromFile(file, maxDim, quality) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height >= width && height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleString('th-TH', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      console.error('Save history failed', err);
      showToast('บันทึกประวัติไม่สำเร็จ (พื้นที่จัดเก็บเต็ม)');
    }
  }

  function addHistoryEntry(entry) {
    const list = getHistory();
    list.unshift(entry);
    saveHistory(list);
  }

  function deleteHistoryEntry(id) {
    const list = getHistory().filter(e => e.id !== id);
    saveHistory(list);
  }

  // ----- Camera flow -----
  btnOpenCamera.addEventListener('click', () => cameraInput.click());

  cameraInput.addEventListener('change', async () => {
    const file = cameraInput.files && cameraInput.files[0];
    if (!file) return;

    try {
      const [uploadUrl, thumbUrl] = await Promise.all([
        resizeImageFromFile(file, 1024, 0.8),
        resizeImageFromFile(file, 220, 0.6),
      ]);
      currentUploadDataUrl = uploadUrl;
      currentThumbDataUrl = thumbUrl;
      previewImg.src = uploadUrl;
      setStage(stagePreview);
    } catch (err) {
      console.error(err);
      showToast('ไม่สามารถอ่านรูปภาพได้');
    } finally {
      cameraInput.value = '';
    }
  });

  btnRetake.addEventListener('click', () => {
    currentUploadDataUrl = null;
    currentThumbDataUrl = null;
    setStage(stageIdle);
  });

  btnAnalyze.addEventListener('click', async () => {
    if (!currentUploadDataUrl) return;
    setStage(stageLoading);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: currentUploadDataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'เกิดข้อผิดพลาด');
      }
      renderResult(data);
    } catch (err) {
      console.error(err);
      errorText.textContent = err.message || 'เชื่อมต่อไม่สำเร็จ กรุณาลองใหม่';
      setStage(stageError);
    }
  });

  btnErrorRetry.addEventListener('click', () => {
    if (currentUploadDataUrl) {
      setStage(stagePreview);
    } else {
      setStage(stageIdle);
    }
  });

  function renderResult(data) {
    currentResult = data;
    const items = Array.isArray(data.items) ? data.items : [];
    const total = Number.isFinite(data.total_items)
      ? data.total_items
      : items.reduce((sum, it) => sum + (Number(it.count) || 0), 0);

    resultTotalNum.textContent = total;
    resultList.innerHTML = '';
    if (items.length === 0) {
      resultList.innerHTML = '<div class="result-item"><span class="result-item__name">ไม่พบสินค้าในรูป</span></div>';
    } else {
      items.forEach(it => {
        const row = document.createElement('div');
        row.className = 'result-item';
        row.innerHTML = `
          <span class="result-item__name">${escapeHtml(it.name)}</span>
          <span class="result-item__count">${Number(it.count) || 0}</span>
        `;
        resultList.appendChild(row);
      });
    }

    if (data.note) {
      resultNote.textContent = '💡 ' + data.note;
      resultNote.classList.remove('hidden');
    } else {
      resultNote.classList.add('hidden');
    }

    addHistoryEntry({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
      thumbnail: currentThumbDataUrl,
      items,
      totalItems: total,
      note: data.note || '',
    });

    setStage(stageResult);
  }

  btnDone.addEventListener('click', () => {
    currentUploadDataUrl = null;
    currentThumbDataUrl = null;
    currentResult = null;
    setStage(stageIdle);
  });

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
  }

  // ----- Navigation -----
  navCamera.addEventListener('click', () => switchView('camera'));
  navHistory.addEventListener('click', () => switchView('history'));

  // ----- History rendering -----
  function renderHistory() {
    const list = getHistory();
    historyList.innerHTML = '';
    historyEmpty.classList.toggle('hidden', list.length > 0);

    list.forEach(entry => {
      const card = document.createElement('div');
      card.className = 'history-card';
      const summary = (entry.items || []).map(it => `${it.name} x${it.count}`).join(', ') || 'ไม่พบสินค้า';
      card.innerHTML = `
        <img class="history-card__thumb" src="${entry.thumbnail || ''}" alt="">
        <div class="history-card__info">
          <div class="history-card__date">${formatDate(entry.timestamp)}</div>
          <div class="history-card__summary">${escapeHtml(summary)}</div>
        </div>
        <div class="history-card__total">${entry.totalItems}</div>
      `;
      card.addEventListener('click', () => openModal(entry.id));
      historyList.appendChild(card);
    });
  }

  btnClearHistory.addEventListener('click', () => {
    if (getHistory().length === 0) return;
    if (confirm('ต้องการล้างประวัติทั้งหมดหรือไม่? การลบนี้ไม่สามารถย้อนกลับได้')) {
      saveHistory([]);
      renderHistory();
      showToast('ล้างประวัติแล้ว');
    }
  });

  function openModal(id) {
    const entry = getHistory().find(e => e.id === id);
    if (!entry) return;
    openEntryId = id;

    modalImg.src = entry.thumbnail || '';
    modalDate.textContent = formatDate(entry.timestamp);
    modalTotalNum.textContent = entry.totalItems;
    modalList.innerHTML = '';
    (entry.items || []).forEach(it => {
      const row = document.createElement('div');
      row.className = 'result-item';
      row.innerHTML = `
        <span class="result-item__name">${escapeHtml(it.name)}</span>
        <span class="result-item__count">${Number(it.count) || 0}</span>
      `;
      modalList.appendChild(row);
    });

    historyModal.classList.remove('hidden');
  }

  function closeModal() {
    historyModal.classList.add('hidden');
    openEntryId = null;
  }

  btnCloseModal.addEventListener('click', closeModal);
  historyModal.addEventListener('click', (e) => {
    if (e.target === historyModal) closeModal();
  });

  btnDeleteEntry.addEventListener('click', () => {
    if (!openEntryId) return;
    if (confirm('ต้องการลบรายการนี้หรือไม่?')) {
      deleteHistoryEntry(openEntryId);
      closeModal();
      renderHistory();
      showToast('ลบรายการแล้ว');
    }
  });

  // ----- Init -----
  setStage(stageIdle);
  switchView('camera');
})();
