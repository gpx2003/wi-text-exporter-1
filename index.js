import { world_names, loadWorldInfo } from '../../../world-info.js';

const MODULE_NAME = 'wi_text_exporter';
let currentEntries = [];

function injectStyles() {
    if (document.getElementById('wi-exp-styles')) return;
    const style = document.createElement('style');
    style.id = 'wi-exp-styles';
    style.textContent = `
        #wi-exp-modal-bg {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            height: 100dvh !important;
            background: rgba(0, 0, 0, 0.78);
            z-index: 999999;
            display: none;
            align-items: flex-start;
            justify-content: center;
            padding: 16px 10px 24px 10px;
            box-sizing: border-box;
            overflow-y: auto;
        }
        #wi-exp-modal {
            background: var(--SmartThemeBlurTintColor, #1e1e24);
            color: var(--SmartThemeBodyColor, #eee);
            border: 1px solid var(--SmartThemeBorderColor, #444);
            border-radius: 10px;
            width: 100%;
            max-width: 650px;
            max-height: 82dvh;
            display: flex;
            flex-direction: column;
            padding: 14px;
            gap: 10px;
            box-shadow: 0 8px 30px rgba(0, 0, 0, 0.6);
            box-sizing: border-box;
        }
        .wi-exp-header {
            display: flex; justify-content: space-between; align-items: center;
            font-size: 16px; font-weight: bold; border-bottom: 1px solid #444; padding-bottom: 8px;
            flex-shrink: 0;
        }
        .wi-exp-row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; flex-shrink: 0; }
        .wi-exp-input, .wi-exp-select {
            background: rgba(0,0,0,0.35); color: inherit;
            border: 1px solid #555; border-radius: 6px; padding: 6px 8px;
            flex: 1; min-width: 120px; box-sizing: border-box;
        }
        .wi-exp-btn {
            background: #3a3f4b; color: #fff; border: 1px solid #555;
            border-radius: 6px; padding: 6px 10px; cursor: pointer; font-size: 13px;
        }
        .wi-exp-btn:hover { background: #4d5464; }
        .wi-exp-btn.primary { background: #2b6cb0; border-color: #3182ce; }
        .wi-exp-btn.primary:hover { background: #2c5282; }
        #wi-exp-list {
            flex: 1; overflow-y: auto; border: 1px solid #444;
            border-radius: 6px; padding: 8px; background: rgba(0,0,0,0.2);
            display: flex; flex-direction: column; gap: 6px; min-height: 150px;
        }
        .wi-exp-item {
            display: flex; align-items: center; gap: 8px; padding: 6px 8px;
            border-radius: 5px; background: rgba(255,255,255,0.04); cursor: pointer;
        }
        .wi-exp-item:hover { background: rgba(255,255,255,0.08); }
        .wi-exp-item.disabled { opacity: 0.45; }
        .wi-exp-item-title { flex: 1; word-break: break-all; font-size: 14px; }
        .wi-exp-item-meta { font-size: 12px; opacity: 0.7; white-space: nowrap; }
    `;
    document.head.appendChild(style);
}

function createModal() {
    if (document.getElementById('wi-exp-modal-bg')) return;
    const html = `
        <div id="wi-exp-modal-bg">
            <div id="wi-exp-modal">
                <div class="wi-exp-header">
                    <span>世界书纯文本导出</span>
                    <button id="wi-exp-close" class="wi-exp-btn">✕ 关闭</button>
                </div>

                <div class="wi-exp-row">
                    <input id="wi-exp-search" class="wi-exp-input" type="text" placeholder="搜索世界书名称..." />
                    <select id="wi-exp-select" class="wi-exp-select"></select>
                </div>

                <div class="wi-exp-row">
                    <button id="wi-exp-sel-blue" class="wi-exp-btn">🔵 全部蓝灯</button>
                    <button id="wi-exp-sel-green" class="wi-exp-btn">🟢 全部绿灯</button>
                    <button id="wi-exp-sel-all" class="wi-exp-btn">✅ 全选(已开启)</button>
                    <button id="wi-exp-sel-clear" class="wi-exp-btn">🗑️ 清空</button>
                    <span id="wi-exp-count" style="font-size:12px; opacity:0.8; margin-left:auto;">已选: 0</span>
                </div>

                <div id="wi-exp-list">
                    <div style="opacity:0.6; text-align:center; padding:20px;">请选择一本世界书</div>
                </div>

                <div class="wi-exp-row">
                    <input id="wi-exp-filename" class="wi-exp-input" type="text" placeholder="输入导出文件名（自动加 .txt）" />
                    <button id="wi-exp-download" class="wi-exp-btn primary">⬇️ 导出 TXT</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);

    $('#wi-exp-close').on('click', () => $('#wi-exp-modal-bg').hide());
    $('#wi-exp-modal-bg').on('click', (e) => {
        if (e.target.id === 'wi-exp-modal-bg') $('#wi-exp-modal-bg').hide();
    });

    // 搜索过滤世界书
    $('#wi-exp-search').on('input', function () {
        renderWorldBookOptions($(this).val().trim().toLowerCase());
    });

    // 切换世界书
    $('#wi-exp-select').on('change', async function () {
        const name = $(this).val();
        if (!name) return;
        $('#wi-exp-filename').val(`${name}_纯文本`);
        await loadEntries(name);
    });

    // 快捷选择按钮
    $('#wi-exp-sel-blue').on('click', () => {
        selectByFilter(e => e.constant === true && !e.disable);
    });
    $('#wi-exp-sel-green').on('click', () => {
        selectByFilter(e => !e.constant && !e.vectorized && !e.disable);
    });
    $('#wi-exp-sel-all').on('click', () => {
        selectByFilter(e => !e.disable);
    });
    $('#wi-exp-sel-clear').on('click', () => {
        selectByFilter(() => false);
    });

    // 导出按钮
    $('#wi-exp-download').on('click', exportSelected);
}

function renderWorldBookOptions(keyword = '') {
    const $select = $('#wi-exp-select');
    const prevVal = $select.val();
    $select.empty();

    const filtered = (world_names || []).filter(n => n.toLowerCase().includes(keyword));
    if (filtered.length === 0) {
        $select.append('<option value="">无匹配世界书</option>');
        return;
    }

    $select.append('<option value="">-- 请选择世界书 --</option>');
    filtered.forEach(name => {
        $select.append(`<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`);
    });

    if (prevVal && filtered.includes(prevVal)) {
        $select.val(prevVal);
    }
}

async function loadEntries(worldName) {
    const $list = $('#wi-exp-list');
    $list.html('<div style="opacity:0.6; text-align:center; padding:20px;">加载中...</div>');

    try {
        const data = await loadWorldInfo(worldName);
        const rawEntries = Object.values(data?.entries || {});

        // 按世界书 order 顺序排列（与之前的 jq sort_by(.order) 一致）
        currentEntries = rawEntries.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

        if (currentEntries.length === 0) {
            $list.html('<div style="opacity:0.6; text-align:center; padding:20px;">该世界书没有条目</div>');
            updateCount();
            return;
        }

        $list.empty();
        currentEntries.forEach((entry, idx) => {
            const isDisabled = Boolean(entry.disable);
            let icon = '🟢';
            if (isDisabled) icon = '⚫';
            else if (entry.constant) icon = '🔵';
            else if (entry.vectorized) icon = '🟣';

            const title = entry.comment || `条目 ${entry.uid ?? idx + 1}`;
            const $item = $(`
                <label class="wi-exp-item ${isDisabled ? 'disabled' : ''}">
                    <input type="checkbox" class="wi-exp-cb" data-idx="${idx}" />
                    <span>${icon}</span>
                    <span class="wi-exp-item-title">${escapeHtml(title)}</span>
                    <span class="wi-exp-item-meta">顺序: ${entry.order ?? 0}</span>
                </label>
            `);
            $list.append($item);
        });

        $('.wi-exp-cb').on('change', updateCount);
        updateCount();
    } catch (err) {
        console.error(`[${MODULE_NAME}] 加载世界书失败:`, err);
        $list.html('<div style="color:#ff6b6b; text-align:center; padding:20px;">加载失败，请检查控制台</div>');
    }
}

function selectByFilter(predicate) {
    $('.wi-exp-cb').each(function () {
        const idx = Number($(this).data('idx'));
        const entry = currentEntries[idx];
        $(this).prop('checked', entry ? Boolean(predicate(entry)) : false);
    });
    updateCount();
}

function updateCount() {
    const count = $('.wi-exp-cb:checked').length;
    $('#wi-exp-count').text(`已选: ${count} / ${currentEntries.length}`);
}

function exportSelected() {
    const selected = [];
    $('.wi-exp-cb:checked').each(function () {
        const idx = Number($(this).data('idx'));
        if (currentEntries[idx]) selected.push(currentEntries[idx]);
    });

    if (selected.length === 0) {
        alert('请至少勾选一个条目！');
        return;
    }

    // 导出格式与之前 jq 完全一致
    const text = selected.map((item, i) => {
        const title = item.comment || `条目 ${item.uid ?? i + 1}`;
        const keys = Array.isArray(item.key) ? item.key.join(', ') : '';
        return `### ${title}\n[触发词: ${keys}]\n${item.content || ''}\n---`;
    }).join('\n');

    let filename = $('#wi-exp-filename').val().trim();
    if (!filename) filename = 'worldbook_clean';
    if (!filename.toLowerCase().endsWith('.txt')) filename += '.txt';

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

jQuery(async () => {
    injectStyles();
    createModal();

    const settingsHtml = `
        <div class="inline-drawer">
            <div class="inline-drawer-toggle inline-drawer-header">
                <b>世界书纯文本导出器</b>
                <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
            </div>
            <div class="inline-drawer-content">
                <button id="wi-exp-open-btn" class="menu_button">打开世界书导出面板</button>
            </div>
        </div>
    `;
    $('#extensions_settings').append(settingsHtml);

    $('#wi-exp-open-btn').on('click', () => {
        renderWorldBookOptions($('#wi-exp-search').val().trim().toLowerCase());
        $('#wi-exp-modal-bg').css('display', 'flex');
    });
});
