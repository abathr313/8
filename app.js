/* ═══════════════════════════════════════════
   Billiard Aim Assistant — Core Engine
   ═══════════════════════════════════════════ */

// ─── DOM Elements ───
const landing = document.getElementById('landing');
const aimScreen = document.getElementById('aimScreen');
const canvas = document.getElementById('aimCanvas');
const ctx = canvas.getContext('2d');
const controlPanel = document.getElementById('controlPanel');

// ─── State ───
let mode = 'calibration'; // 'calibration' | 'aim'
let isLocked = false;
let activePoint = 'A';
let dpr = window.devicePixelRatio || 1;

// ─── Line Colors ───
const LINE_COLORS = [
    { color: '#FFFFFF', name: 'أبيض' },
    { color: '#39FF14', name: 'فسفوري' },
    { color: '#FF3131', name: 'أحمر' }
];
let colorIndex = 0;

// ─── Table Bounds ───
let table = { left: 0, top: 0, right: 0, bottom: 0 };

// ─── Points ───
let pointA = { x: 0, y: 0 };
let pointB = { x: 0, y: 0 };

// ─── Calibration Handles ───
let handles = [];
const HANDLE_SIZE = 18;
let activeHandle = -1;
let isDraggingTable = false;
let tableDragOffset = { x: 0, y: 0 };

// ─── Dragging ───
let dragging = null; // null | 'A' | 'B'
const TOUCH_RADIUS = 35;

// ─── Animation ───
let pulsePhase = 0;
let animFrame;

// ─── Panel Drag ───
let panelDragging = false;
let panelStartY = 0;
let panelOffsetY = 0;

/* ═══════════════════════════════════════════
   INITIALIZATION
   ═══════════════════════════════════════════ */

function startApp() {
    landing.classList.remove('active');
    aimScreen.classList.add('active');
    controlPanel.style.display = 'flex';
    
    resizeCanvas();
    initTable();
    startAnimation();

    // Fullscreen hint
    const hint = document.createElement('div');
    hint.className = 'fullscreen-hint';
    hint.textContent = '💡 للتجربة الأفضل: أضف للشاشة الرئيسية';
    document.body.appendChild(hint);
}

function closeApp() {
    cancelAnimationFrame(animFrame);
    aimScreen.classList.remove('active');
    controlPanel.style.display = 'none';
    landing.classList.add('active');
    mode = 'calibration';
    isLocked = false;
    updateLockUI();
}

function resizeCanvas() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function initTable() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const margin = 40;
    table.left = margin;
    table.top = h * 0.15;
    table.right = w - margin;
    table.bottom = h * 0.85;

    pointA.x = table.left + (table.right - table.left) * 0.35;
    pointA.y = table.top + (table.bottom - table.top) * 0.65;
    pointB.x = table.left + (table.right - table.left) * 0.6;
    pointB.y = table.top + (table.bottom - table.top) * 0.4;

    updateHandles();
}

function updateHandles() {
    const mx = (table.left + table.right) / 2;
    const my = (table.top + table.bottom) / 2;
    handles = [
        { x: table.left, y: table.top },      // 0: TL
        { x: mx, y: table.top },              // 1: TC
        { x: table.right, y: table.top },     // 2: TR
        { x: table.right, y: my },            // 3: RC
        { x: table.right, y: table.bottom },  // 4: BR
        { x: mx, y: table.bottom },           // 5: BC
        { x: table.left, y: table.bottom },   // 6: BL
        { x: table.left, y: my }              // 7: LC
    ];
}

window.addEventListener('resize', () => {
    resizeCanvas();
    if (mode === 'calibration') {
        initTable();
    }
});

/* ═══════════════════════════════════════════
   ANIMATION LOOP
   ═══════════════════════════════════════════ */

function startAnimation() {
    function loop() {
        pulsePhase += 0.06;
        if (pulsePhase > Math.PI * 2) pulsePhase -= Math.PI * 2;
        draw();
        animFrame = requestAnimationFrame(loop);
    }
    loop();
}

/* ═══════════════════════════════════════════
   DRAWING
   ═══════════════════════════════════════════ */

function draw() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    if (mode === 'calibration') {
        drawCalibration(w, h);
    } else {
        drawAim(w, h);
    }
}

// ─── Calibration Mode ───
function drawCalibration(w, h) {
    // Dim overlay outside table
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, w, table.top);
    ctx.fillRect(0, table.bottom, w, h - table.bottom);
    ctx.fillRect(0, table.top, table.left, table.bottom - table.top);
    ctx.fillRect(table.right, table.top, w - table.right, table.bottom - table.top);

    // Table area (subtle fill)
    ctx.fillStyle = 'rgba(0,229,255,0.03)';
    ctx.fillRect(table.left, table.top, table.right - table.left, table.bottom - table.top);

    // Table border (animated glow)
    const glowAlpha = 0.4 + Math.sin(pulsePhase) * 0.2;
    ctx.strokeStyle = `rgba(0,229,255,${glowAlpha})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(table.left, table.top, table.right - table.left, table.bottom - table.top);

    // Secondary glow
    ctx.strokeStyle = `rgba(0,229,255,${glowAlpha * 0.3})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(table.left, table.top, table.right - table.left, table.bottom - table.top);

    // Corner/edge handles
    updateHandles();
    for (const h of handles) {
        ctx.fillStyle = '#00E5FF';
        roundRect(h.x - HANDLE_SIZE/2, h.y - HANDLE_SIZE/2, HANDLE_SIZE, HANDLE_SIZE, 4);
        ctx.fill();
        // White border
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 1;
        roundRect(h.x - HANDLE_SIZE/2, h.y - HANDLE_SIZE/2, HANDLE_SIZE, HANDLE_SIZE, 4);
        ctx.stroke();
    }

    // Instruction text
    const textAlpha = 0.5 + Math.sin(pulsePhase) * 0.3;
    ctx.fillStyle = `rgba(255,255,255,${textAlpha})`;
    ctx.font = 'bold 15px Tajawal, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('اسحب الإطار ليطابق حدود الطاولة', w / 2, table.top - 18);

    // Confirm button
    drawConfirmButton(w);
}

function drawConfirmButton(w) {
    const btnW = 170;
    const btnH = 46;
    const bx = (w - btnW) / 2;
    const by = table.bottom + 28;

    // Gradient bg
    const grad = ctx.createLinearGradient(bx, by, bx + btnW, by);
    grad.addColorStop(0, '#00E5FF');
    grad.addColorStop(1, '#00B8D4');
    ctx.fillStyle = grad;
    roundRect(bx, by, btnW, btnH, 23);
    ctx.fill();

    // Shadow
    ctx.shadowColor = 'rgba(0,229,255,0.3)';
    ctx.shadowBlur = 16;
    roundRect(bx, by, btnW, btnH, 23);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Text
    ctx.fillStyle = '#0D1117';
    ctx.font = 'bold 16px Tajawal, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓ تأكيد الحدود', bx + btnW / 2, by + btnH / 2 + 6);

    // Store rect for click detection
    window._confirmBtn = { x: bx, y: by, w: btnW, h: btnH };
}

// ─── Aim Mode ───
function drawAim(w, h) {
    const lineColor = LINE_COLORS[colorIndex].color;

    // Subtle table border
    ctx.strokeStyle = 'rgba(0,229,255,0.15)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(table.left, table.top, table.right - table.left, table.bottom - table.top);

    // Pockets
    drawPockets();

    // ─── Main line A → B ───
    ctx.beginPath();
    ctx.moveTo(pointA.x, pointA.y);
    ctx.lineTo(pointB.x, pointB.y);
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([]);
    ctx.stroke();

    // Glow on main line
    const glowAlpha = 0.1 + Math.sin(pulsePhase) * 0.08;
    ctx.beginPath();
    ctx.moveTo(pointA.x, pointA.y);
    ctx.lineTo(pointB.x, pointB.y);
    ctx.strokeStyle = lineColor.replace(')', `,${glowAlpha})`).replace('rgb', 'rgba').replace('#', '');
    ctx.lineWidth = 7;
    // Use hex to rgba conversion
    ctx.strokeStyle = hexToRgba(lineColor, glowAlpha);
    ctx.stroke();

    // ─── Ray cast from B ───
    drawRayCast(lineColor);

    // ─── Point A (Cue ball) ───
    drawPoint(pointA, '#00E676', 'A', activePoint === 'A');

    // ─── Point B (Target ball) ───
    drawPoint(pointB, '#FF5252', 'B', activePoint === 'B');
}

function drawPoint(pt, color, label, isActive) {
    const r = 15;
    const pulseR = r + 4 * Math.abs(Math.sin(pulsePhase));

    // Active pulse ring
    if (isActive && !isLocked) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pulseR + 4, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(color, 0.3 + Math.sin(pulsePhase) * 0.15);
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // Outer ring
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Label
    ctx.fillStyle = label === 'A' ? '#0D1117' : '#FFFFFF';
    ctx.font = 'bold 12px Tajawal, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, pt.x, pt.y + 4.5);
}

function drawPockets() {
    const pockets = [
        { x: table.left, y: table.top },
        { x: (table.left + table.right) / 2, y: table.top },
        { x: table.right, y: table.top },
        { x: table.left, y: table.bottom },
        { x: (table.left + table.right) / 2, y: table.bottom },
        { x: table.right, y: table.bottom }
    ];

    for (const p of pockets) {
        // Dark fill
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fill();
        // Gold ring
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }
}

function drawRayCast(lineColor) {
    let dx = pointB.x - pointA.x;
    let dy = pointB.y - pointA.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return;
    dx /= len;
    dy /= len;

    let startX = pointB.x;
    let startY = pointB.y;
    let dirX = dx;
    let dirY = dy;

    for (let bounce = 0; bounce <= 2; bounce++) {
        const hit = raycastToTable(startX, startY, dirX, dirY);
        if (!hit) break;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(hit.x, hit.y);
        
        if (bounce === 0) {
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = 2;
            ctx.setLineDash([10, 7]);
        } else {
            ctx.strokeStyle = hexToRgba(lineColor, 0.5);
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 9]);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Bounce glow on first segment
        if (bounce === 0) {
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(hit.x, hit.y);
            ctx.strokeStyle = hexToRgba(lineColor, 0.08);
            ctx.lineWidth = 6;
            ctx.setLineDash([10, 7]);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Bounce indicator dot
        ctx.beginPath();
        ctx.arc(hit.x, hit.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#FFD700';
        ctx.fill();

        // Reflect
        if (hit.wall === 'left' || hit.wall === 'right') {
            dirX = -dirX;
        } else {
            dirY = -dirY;
        }
        startX = hit.x;
        startY = hit.y;
    }
}

/* ═══════════════════════════════════════════
   PHYSICS — Ray-Table Intersection
   ═══════════════════════════════════════════ */

function raycastToTable(ox, oy, dx, dy) {
    let minT = Infinity;
    let hitWall = null;

    if (dx < 0) {
        const t = (table.left - ox) / dx;
        if (t > 1 && t < minT) { minT = t; hitWall = 'left'; }
    }
    if (dx > 0) {
        const t = (table.right - ox) / dx;
        if (t > 1 && t < minT) { minT = t; hitWall = 'right'; }
    }
    if (dy < 0) {
        const t = (table.top - oy) / dy;
        if (t > 1 && t < minT) { minT = t; hitWall = 'top'; }
    }
    if (dy > 0) {
        const t = (table.bottom - oy) / dy;
        if (t > 1 && t < minT) { minT = t; hitWall = 'bottom'; }
    }

    if (!hitWall) return null;
    return {
        x: ox + dx * minT,
        y: oy + dy * minT,
        wall: hitWall
    };
}

/* ═══════════════════════════════════════════
   CONTROLS
   ═══════════════════════════════════════════ */

function movePoint(dx, dy) {
    if (isLocked) return;
    if (activePoint === 'A') {
        pointA.x += dx;
        pointA.y += dy;
    } else {
        pointB.x += dx;
        pointB.y += dy;
    }
}

function switchPoint() {
    activePoint = activePoint === 'A' ? 'B' : 'A';
    document.getElementById('switchLabel').textContent = activePoint;
    document.getElementById('switchIndicator').style.background =
        activePoint === 'A' ? '#00E676' : '#FF5252';
}

function toggleLock() {
    isLocked = !isLocked;
    updateLockUI();
}

function updateLockUI() {
    const btn = document.getElementById('btnLock');
    btn.textContent = isLocked ? '🔓' : '🔒';
    btn.classList.toggle('locked', isLocked);
}

function cycleColor() {
    colorIndex = (colorIndex + 1) % LINE_COLORS.length;
    document.getElementById('colorDot').style.background = LINE_COLORS[colorIndex].color;
    document.getElementById('colorLabel').textContent = LINE_COLORS[colorIndex].name;
    document.getElementById('colorLabel').style.color = LINE_COLORS[colorIndex].color;
}

function recalibrate() {
    mode = 'calibration';
    isLocked = false;
    updateLockUI();
}

/* ═══════════════════════════════════════════
   TOUCH / MOUSE HANDLING
   ═══════════════════════════════════════════ */

canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
canvas.addEventListener('pointermove', onPointerMove, { passive: false });
canvas.addEventListener('pointerup', onPointerUp, { passive: false });

function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}

function onPointerDown(e) {
    e.preventDefault();
    const p = getCanvasPos(e);

    if (mode === 'calibration') {
        // Confirm button
        const btn = window._confirmBtn;
        if (btn && p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
            mode = 'aim';
            // Reset points inside table
            pointA.x = table.left + (table.right - table.left) * 0.35;
            pointA.y = table.top + (table.bottom - table.top) * 0.65;
            pointB.x = table.left + (table.right - table.left) * 0.6;
            pointB.y = table.top + (table.bottom - table.top) * 0.4;
            return;
        }

        // Check handles
        for (let i = 0; i < handles.length; i++) {
            if (dist(p, handles[i]) < TOUCH_RADIUS) {
                activeHandle = i;
                canvas.setPointerCapture(e.pointerId);
                return;
            }
        }

        // Drag whole table
        if (p.x > table.left && p.x < table.right && p.y > table.top && p.y < table.bottom) {
            isDraggingTable = true;
            tableDragOffset.x = p.x - table.left;
            tableDragOffset.y = p.y - table.top;
            canvas.setPointerCapture(e.pointerId);
            return;
        }
    }

    if (mode === 'aim' && !isLocked) {
        if (dist(p, pointA) < TOUCH_RADIUS) {
            dragging = 'A';
            activePoint = 'A';
            document.getElementById('switchLabel').textContent = 'A';
            document.getElementById('switchIndicator').style.background = '#00E676';
            canvas.setPointerCapture(e.pointerId);
            return;
        }
        if (dist(p, pointB) < TOUCH_RADIUS) {
            dragging = 'B';
            activePoint = 'B';
            document.getElementById('switchLabel').textContent = 'B';
            document.getElementById('switchIndicator').style.background = '#FF5252';
            canvas.setPointerCapture(e.pointerId);
            return;
        }
    }
}

function onPointerMove(e) {
    e.preventDefault();
    const p = getCanvasPos(e);

    if (mode === 'calibration') {
        if (activeHandle >= 0) {
            moveHandle(activeHandle, p.x, p.y);
            return;
        }
        if (isDraggingTable) {
            const tw = table.right - table.left;
            const th = table.bottom - table.top;
            const w = window.innerWidth;
            const h = window.innerHeight;
            table.left = Math.max(0, Math.min(w - tw, p.x - tableDragOffset.x));
            table.top = Math.max(0, Math.min(h - th, p.y - tableDragOffset.y));
            table.right = table.left + tw;
            table.bottom = table.top + th;
            return;
        }
    }

    if (mode === 'aim' && !isLocked) {
        if (dragging === 'A') {
            pointA.x = p.x;
            pointA.y = p.y;
        } else if (dragging === 'B') {
            pointB.x = p.x;
            pointB.y = p.y;
        }
    }
}

function onPointerUp(e) {
    activeHandle = -1;
    isDraggingTable = false;
    dragging = null;
}

function moveHandle(idx, x, y) {
    const MIN = 80;
    switch (idx) {
        case 0: table.left = Math.min(x, table.right - MIN); table.top = Math.min(y, table.bottom - MIN); break;
        case 1: table.top = Math.min(y, table.bottom - MIN); break;
        case 2: table.right = Math.max(x, table.left + MIN); table.top = Math.min(y, table.bottom - MIN); break;
        case 3: table.right = Math.max(x, table.left + MIN); break;
        case 4: table.right = Math.max(x, table.left + MIN); table.bottom = Math.max(y, table.top + MIN); break;
        case 5: table.bottom = Math.max(y, table.top + MIN); break;
        case 6: table.left = Math.min(x, table.right - MIN); table.bottom = Math.max(y, table.top + MIN); break;
        case 7: table.left = Math.min(x, table.right - MIN); break;
    }
}

/* ═══════════════════════════════════════════
   PANEL DRAG (vertical)
   ═══════════════════════════════════════════ */

const panelHandle = document.getElementById('panelHandle');
panelHandle.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    panelDragging = true;
    panelStartY = e.clientY;
    panelOffsetY = controlPanel.getBoundingClientRect().top;
    panelHandle.setPointerCapture(e.pointerId);
});

panelHandle.addEventListener('pointermove', (e) => {
    if (!panelDragging) return;
    e.preventDefault();
    const dy = e.clientY - panelStartY;
    const newTop = panelOffsetY + dy;
    const maxTop = window.innerHeight - controlPanel.offsetHeight;
    controlPanel.style.top = Math.max(10, Math.min(maxTop, newTop)) + 'px';
    controlPanel.style.transform = 'none';
});

panelHandle.addEventListener('pointerup', () => { panelDragging = false; });

/* ═══════════════════════════════════════════
   UTILITIES
   ═══════════════════════════════════════════ */

function dist(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
}

function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function hexToRgba(hex, alpha) {
    hex = hex.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}

/* ═══════════════════════════════════════════
   PWA SERVICE WORKER REG
   ═══════════════════════════════════════════ */

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
    });
}
