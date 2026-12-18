const GAME = { assets: 'src/assets/', version: '4.0.0', author: 'EdwinToons' };
const FILE_TYPES = { image: 'webp', anim: 'webp', audio: 'webm', };

const resources = {
    brutus:     `${GAME.assets}brutus.${FILE_TYPES.image}`,
    playerWalk: `${GAME.assets}brutus_walk.${FILE_TYPES.anim}`, 
    playerEat:  `${GAME.assets}brutus_eat.${FILE_TYPES.anim}`,
    playerSick: `${GAME.assets}brutus_eat_sick.${FILE_TYPES.anim}`,
    falling:    `${GAME.assets}pizza.${FILE_TYPES.image}`,
    badpizza:   `${GAME.assets}bad_pizza.${FILE_TYPES.image}`,
    brutusFrozen: `${GAME.assets}brutus_frozen.gif`,
    music:      `${GAME.assets}soundtrack.${FILE_TYPES.audio}`,
    music2:     `${GAME.assets}soundtrack-2.${FILE_TYPES.audio}`,
    sfxEat:     `${GAME.assets}eat.${FILE_TYPES.audio}`,
    error:      `${GAME.assets}error.${FILE_TYPES.audio}`,
    success:    `${GAME.assets}sucess.${FILE_TYPES.audio}`,
    explode:    `${GAME.assets}explode.${FILE_TYPES.audio}`,
    play:       `${GAME.assets}play.${FILE_TYPES.audio}`,
    cooldown:   1205
};

const hitbox = {
    pizza:  { w: 768, h: 512, offX: 128, offY: 256, full: 1024 },
    player: { w: 384, h: 352, offX: 192, offY: 208, full: 768 }
};

/*
--------------------------------------------------
  [+] ANIMACIONES DE OVERLAYS (ENTRADA Y SALIDA REALES)
--------------------------------------------------
*/
const UIAnim = {
    timers: new WeakMap(),

    syncStateSprites() {
        const pauseSprite = document.getElementById('pause-sprite');
        const gameoverSprite = document.getElementById('gameover-sprite');
        const victorySprite = document.getElementById('victory-sprite');

        if (pauseSprite) pauseSprite.src = resources.brutusFrozen;
        if (gameoverSprite) gameoverSprite.src = resources.playerSick;
        if (victorySprite) victorySprite.src = resources.playerEat;
    },

    show(el, displayMode = 'flex') {
        if (!el) return;
        const prevTimer = this.timers.get(el);
        if (prevTimer) clearTimeout(prevTimer);

        el.classList.remove('is-closing');
        el.style.display = displayMode;
        void el.offsetWidth;
        el.classList.add('is-visible');
    },

    hide(el, onDone) {
        if (!el) {
            if (typeof onDone === 'function') onDone();
            return;
        }

        const prevTimer = this.timers.get(el);
        if (prevTimer) clearTimeout(prevTimer);

        if (getComputedStyle(el).display === 'none') {
            el.classList.remove('is-visible', 'is-closing');
            if (typeof onDone === 'function') onDone();
            return;
        }

        el.classList.remove('is-visible');
        el.classList.add('is-closing');

        const finish = () => {
            el.classList.remove('is-closing');
            el.style.display = 'none';
            this.timers.delete(el);
            if (typeof onDone === 'function') onDone();
        };

        const timer = setTimeout(finish, 320);
        this.timers.set(el, timer);
    }
};

/*
--------------------------------------------------
  [+] EFECTOS VISUALES DE UI (SOLO UI, SIN GLOW)
--------------------------------------------------
*/
const UIFX = {
    streak: 0,
    enterSideToggle: false,
    entranceRaf: null,

    spawnPopup(text, x, y, type = 'accent') {
        const layer = document.getElementById('floating-fx');
        if (!layer) return;

        const el = document.createElement('span');
        el.className = `fx-popup fx-${type}`;
        el.textContent = text;
        el.style.left = `${Math.max(24, Math.min(window.innerWidth - 24, x))}px`;
        el.style.top = `${Math.max(40, y)}px`;

        layer.appendChild(el);
        el.addEventListener('animationend', () => el.remove(), { once: true });
    },

    pulseLives(type) {
        const livesBox = document.getElementById('lives-display');
        if (!livesBox) return;
        const cls = type === 'heal' ? 'hud-heal' : 'hud-hit';
        livesBox.classList.remove('hud-heal', 'hud-hit');
        void livesBox.offsetWidth;
        livesBox.classList.add(cls);
    },

    updateStreak(reset = false) {
        const badge = document.getElementById('streak-badge');
        if (!badge) return;

        if (reset) {
            this.streak = 0;
            badge.style.display = 'none';
            badge.classList.remove('is-visible');
            return;
        }

        this.streak++;
        if (this.streak >= 3) {
            badge.textContent = `🔥 x${this.streak}`;
            badge.style.display = 'inline-block';
            badge.classList.remove('streak-pop');
            void badge.offsetWidth;
            badge.classList.add('streak-pop');
        }
    },

    rippleAvatar() {
        const wrap = document.getElementById('avatar-ring');
        if (!wrap) return;
        wrap.classList.remove('avatar-pulse');
        void wrap.offsetWidth;
        wrap.classList.add('avatar-pulse');
    },

    dropCounter() {
        const wrap = document.getElementById('counter-wrap');
        if (!wrap) return;
        wrap.classList.remove('counter-drop');
        void wrap.offsetWidth;
        wrap.classList.add('counter-drop');
    },

    playStartSfx() {
        if (typeof Settings !== 'undefined' && !Settings.music) return;
        const startSfx = new Audio(resources.play);
        startSfx.currentTime = 0;
        startSfx.play().catch(() => {
            const fallback = new Audio(resources.sfxEat);
            fallback.currentTime = 0;
            fallback.play().catch(() => {});
        });
    },

    animatePlayerEntrance(playerObj, playerElement, canvasEl) {
        if (this.entranceRaf) {
            cancelAnimationFrame(this.entranceRaf);
            this.entranceRaf = null;
        }

        const fromLeft = this.enterSideToggle;
        this.enterSideToggle = !this.enterSideToggle;

        const targetX = canvasEl.width / 2 - (playerObj.w / 2);
        const startX = fromLeft ? -playerObj.w : canvasEl.width;

        playerObj.x = startX;
        playerObj.lastX = startX;
        playerElement.style.left = `${playerObj.x}px`;
        playerElement.style.display = 'block';
        playerElement.src = `${resources.playerWalk}?t=${Date.now()}`;
        playerElement.classList.toggle('mirrored', !fromLeft);

        const duration = 560;
        const startTime = performance.now();

        const step = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(1, elapsed / duration);
            const eased = 1 - Math.pow(1 - progress, 3);

            playerObj.x = startX + (targetX - startX) * eased;
            playerObj.lastX = playerObj.x;
            playerElement.style.left = `${playerObj.x}px`;

            if (progress < 1) {
                this.entranceRaf = requestAnimationFrame(step);
            } else {
                this.entranceRaf = null;
                playerObj.x = targetX;
                playerObj.lastX = targetX;
                playerElement.style.left = `${playerObj.x}px`;
                playerElement.classList.remove('mirrored');
                if (!playerObj.isEating && !playerObj.isSick) {
                    playerElement.src = resources.brutus;
                }
            }
        };

        this.entranceRaf = requestAnimationFrame(step);
    }
};

const Settings = {
    music:      localStorage.getItem('settings_music') !== 'false',
    haptics:    localStorage.getItem('settings_haptics') !== 'false',
    fullScreen: localStorage.getItem('settings_fullscreen') !== 'false',

    init() {
        this.applySettings();
        this.updateButtons();
        window.addEventListener('languageChanged', () => this.updateButtons());

        document.addEventListener('fullscreenchange', () => {
            this.fullScreen = Boolean(document.fullscreenElement);
            localStorage.setItem('settings_fullscreen', this.fullScreen);
        });

        const retryFullScreen = () => {
            if (!this.fullScreen || document.fullscreenElement) {
                document.removeEventListener('click', retryFullScreen);
                return;
            }

            if (document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen()
                    .then(() => {
                        document.removeEventListener('click', retryFullScreen);
                    })
                    .catch((err) => {
                        console.warn('[-] Failed:', err);
                    });
            }
        };

        document.addEventListener('click', retryFullScreen);
    },
    toggleMusic() 
    {
        this.music = !this.music;
        localStorage.setItem('settings_music', this.music);
        this.applySettings();
        this.updateButtons();
    },
    toggleHaptics() 
    {
        this.haptics = !this.haptics;
        localStorage.setItem('settings_haptics', this.haptics);
        this.updateButtons();
    },
    toggleFullScreen() 
    {
        this.fullScreen = !this.fullScreen;
        localStorage.setItem('settings_fullscreen', this.fullScreen);
        this.applyFullScreen();
    },
    applySettings() 
    {
        if (window.bgMusic) { window.bgMusic.muted = !this.music; }
        this.applyFullScreen();
    },
    applyFullScreen() {
        if (this.fullScreen) {
            if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch((err) => {
                    console.warn('[!] Fullscreen blocked on start/change', err);
                });
            }
        } else {
            if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch((err) => {
                    console.warn('[-] Failed', err);
                });
            }
        }
    },
    updateButtons() {
        const musicLabel   = document.querySelector('[data-i18n="settings_music"]');
        const hapticsLabel = document.querySelector('[data-i18n="settings_haptics"]');

        if(musicLabel) {
            const status   = this.music ? "ON" : "OFF";
            const baseText = musicLabel.textContent.split(':')[0];
            musicLabel.textContent = `${baseText}: ${status}`;
        }
        if(hapticsLabel) {
            const status   = this.haptics ? "ON" : "OFF";
            const baseText = hapticsLabel.textContent.split(':')[0];
            hapticsLabel.textContent = `${baseText}: ${status}`;
        }
    },
    open()  { UIAnim.show(document.getElementById('settings-overlay'), 'flex'); },
    close() { UIAnim.hide(document.getElementById('settings-overlay')); }
};

const Haptics = {
    vibratePizza:   function() { if ("vibrate" in navigator) { navigator.vibrate(40); } },
    vibrateLose:    function() { if ("vibrate" in navigator) { navigator.vibrate([100, 50, 100]); } },
    vibrateSuccess: function() { if ("vibrate" in navigator) { navigator.vibrate([80, 40, 150]); } },
    vibrateExplode: function() { if ("vibrate" in navigator) { navigator.vibrate([500, 50, 500]); } }
};

const bgMusic = new Audio(resources.music);
bgMusic.loop = true;

const bgMusic2 = new Audio(resources.music2);
bgMusic2.loop = true;

const ThemeEngine = {
    allThemes: [],
    selectedThemeFile: localStorage.getItem('selected_theme_file') || 'theme-classic.css',

    async init() {
        try {
            const response = await fetch('src/themes/themes.json');
            const data = await response.json();
            this.allThemes = data.themes;
            this.renderThemeList();
            this.applySavedTheme();
        } catch (e) {
            console.error("[-] Failed", e);
        }
    },

    renderThemeList() {
        const container = document.getElementById('theme-slider');
        if (!container) return;

        this.allThemes.forEach(theme => {
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `<span>${theme.name}</span>`;
            card.onclick = () => this.selectTheme(theme.file, card);
            
            if (theme.file === this.selectedThemeFile) card.classList.add('selected');
            
            container.appendChild(card);
        });
    },

    selectTheme(file, element) {
        this.selectedThemeFile = file;
        
        document.querySelectorAll('#theme-slider .card').forEach(c => c.classList.remove('selected'));
        element.classList.add('selected');

        document.getElementById('apply-theme-btn').style.display = 'block';
    },

    applyChanges() {
        localStorage.setItem('selected_theme_file', this.selectedThemeFile);
        this.applySavedTheme();
        document.getElementById('apply-theme-btn').style.display = 'none';
    },

    applySavedTheme() {
        let themeLink = document.getElementById('dynamic-theme-link');
        
        if (!themeLink) {
            themeLink = document.createElement('link');
            themeLink.id = 'dynamic-theme-link';
            themeLink.rel = 'stylesheet';
            document.head.appendChild(themeLink);
        }
        
        themeLink.href = `src/themes/${this.selectedThemeFile}`;
        applyRussianFont();
    }
};

const initialFont = getComputedStyle(document.documentElement).getPropertyValue('--font-main').trim();
const baseFont = initialFont.includes('Comic Neue Cyrillic') ? "'Comic Neue', sans-serif" : initialFont;

function applyRussianFont(lang = localStorage.getItem('brutus-lang')) {
    const theme = (typeof ThemeEngine !== 'undefined' && ThemeEngine.selectedThemeFile)
        ? ThemeEngine.selectedThemeFile
        : (localStorage.getItem('selected_theme_file') || '');

    const skipTheme = theme.includes('color-mix/style.css') || theme.includes('game-boy/style.css');
    const rootStyle = document.documentElement.style;

    if (skipTheme) {
        rootStyle.removeProperty('--font-main');
        return;
    }

    rootStyle.setProperty(
        '--font-main',
        lang === 'ru' ? "'Comic Neue Cyrillic', sans-serif" : baseFont
    );
}


const langBtn = document.getElementById('lang-current');
const langIcon = document.getElementById('lang-current-icon');
const langLabel = document.getElementById('lang-current-label');
const langOptions = document.getElementById('lang-options');

const langNames = {
    ca: "Català",
    en: "English",
    es: "Español",
    fr: "Français",
    it: "Italiano",
    pt: "Português",
    ru: "Русский"
};

const langEmojis = {
    ca: "🇦🇩",
    en: "🇺🇸",
    es: "🇪🇸",
    fr: "🇫🇷",
    it: "🇮🇹",
    pt: "🇧🇷",
    ru: "🇷🇺"
};

function getLocateFlagUrl(lang) {
    const baseAssets = (typeof GAME !== 'undefined' && GAME.assets) ? GAME.assets : 'src/assets/';
    const imgExt = (typeof FILE_TYPES !== 'undefined' && FILE_TYPES.image) ? FILE_TYPES.image : 'webp';
    return `${baseAssets}locate/${lang}.${imgExt}`;
}

function detectLocateFlag(lang) {
    if (!langIcon) return;

    const fallbackEmoji = langEmojis[lang] || "🌐";
    const flagUrl = getLocateFlagUrl(lang);
    const detector = new Image();

    detector.onload = () => {
        langIcon.innerHTML = `<img src="${flagUrl}" alt="${lang}" class="flag-icon" />`;
    };

    detector.onerror = () => {
        langIcon.textContent = fallbackEmoji;
    };

    detector.src = flagUrl;
}

async function setLanguage(lang) {
    try {
        const response = await fetch(`src/i18n/${lang}_Localizable.json`);
        if (!response.ok) throw new Error("Archivo JSON no encontrado");
        const texts = await response.json();

        localStorage.setItem('brutus-lang', lang);
        document.documentElement.lang = lang;
        applyRussianFont(lang);
        
        detectLocateFlag(lang);

        if (langLabel) {
            langLabel.textContent = langNames[lang] || lang.toUpperCase();
        }

        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (texts[key]) el.textContent = texts[key];
        });

        window.dispatchEvent(new CustomEvent('languageChanged', { detail: { texts } }));

        langOptions?.classList.remove('show');

    } catch (error) {
        console.error("Error cargando el idioma:", error);
        if (lang !== 'en') setLanguage('en');
    }
}

langBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    langOptions?.classList.toggle('show');
});

document.querySelectorAll('.lang-option').forEach(option => {
    option.addEventListener('click', () => {
        const selectedLang = option.getAttribute('data-value');
        setLanguage(selectedLang);
    });
});

window.addEventListener('click', () => {
    langOptions?.classList.remove('show');
});

const initLanguages = () => {
    const savedLang   =   localStorage.getItem('brutus-lang');
    const browserLang =   navigator.language.split('-')[0];
    const supported   =   ['ca', 'en', 'es', 'fr', 'it', 'pt', 'ru'];
    
    const defaultLang = savedLang || (supported.includes(browserLang) ? browserLang : 'en');
    
    setLanguage(defaultLang);
};

window.addEventListener('DOMContentLoaded', () => {
    UIAnim.syncStateSprites();
    Settings.init();
    ThemeEngine.init();
    initLanguages();
});

window.addEventListener('error', (event) => {
    const errorScreen = document.getElementById('crash');
    const errorMsg = document.getElementById('error-message');
    const errorStack = document.getElementById('error-stack');
    
    if (errorScreen) UIAnim.show(errorScreen, 'flex');
    
    if (errorMsg) {
        errorMsg.textContent = `${event.message}`;
    }
    
    if (errorStack) {
        if (event.error && event.error.stack) {
            errorStack.textContent = event.error.stack;
        } else {
            errorStack.textContent = `at ${event.filename}:${event.lineno}:${event.colno}`;
        }
    }
});

window.addEventListener('load', () => {
    const loader = document.getElementById('loader');
    document.body.classList.remove('loading');

    if (loader) {
        UIAnim.hide(loader);
    }
});

const canvas    = document.getElementById('game-canvas');
const ctx       = canvas.getContext('2d');
const playerImg = document.getElementById('player-img');
const counterEl = document.getElementById('counter');
const livesEl   = document.getElementById('lives-display');

const keys = { ArrowLeft: false, ArrowRight: false };
const keyboardSpeed = 32;

const brutusInteractive = document.getElementById('brutus-interactive');
const sfxEat = new Audio(resources.sfxEat);

const imgPizza = new Image();
imgPizza.src = resources.falling;
const imgBadpizza = new Image();
imgBadpizza.src = resources.badpizza;

/*
--------------------------------------------------
 [+] DATOS EN EL JUEGO
--------------------------------------------------
*/

let score = 0, lives = 5, isPlaying = false;

let extraLives = [];
let pizzas = [];
let badpizzas = [];
let bombs = [];

let baseSpeed = 5.5; 
let isPaused = false;
let isDragging = false;
let dragOffset = 0;

let player = {
    x: 0, y: 0, w: 180, h: 180, lastX: 0,
    isEating: false,
    isSick: false,
    isHurt: false,
    isDead: false,
    eatTimer: null,
    animTimer: null
};

let state = {
    isWaiting: false
};

/*
--------------------------------------------------
  [+] FUNCIONES 
--------------------------------------------------
*/

function init() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.imageSmoothingEnabled = false;
    player.y = canvas.height - 190;
    player.x = canvas.width / 2 - (player.w / 2);
    playerImg.style.left = player.x + 'px';
    playerImg.style.display = 'block';
    playerImg.src = resources.brutus;
}

function setDisplay(elements) {
    for (const [id, value] of Object.entries(elements)) {
        const target = document.getElementById(id);
        if (!target) continue;

        if (value === 'none') {
            UIAnim.hide(target);
        } else {
            UIAnim.show(target, value);
        }
    }
}

function handleGameClick() {
    if (state.isWaiting) return;
    state.isWaiting = true;
    if (typeof Haptics !== 'undefined' && Settings.haptics) {Haptics.vibratePizza();}
    sfxEat.currentTime = 0;
    sfxEat.play().catch(() => {});
    
    UIFX.rippleAvatar();
    brutusInteractive.src = resources.playerEat + "?t=" + Date.now();
    brutusInteractive.classList.add('disabled');

    setTimeout(() => {
        brutusInteractive.src = resources.brutus;
        brutusInteractive.classList.remove('disabled');
        state.isWaiting = false;
    }, resources.cooldown);
}

function createItem(size, maxSpeed) {
    return {
        x: Math.random() * (canvas.width - size),
        y: -Math.random() * 800 - 100,
        size: size,
        speedOffset: Math.random() * maxSpeed,
        history: []
    };
}

function createPizza() { return createItem(70, 1.2); }
function createBadpizza() { return createItem(70, 2.0); }
function createExtraLife() { return createItem(40, 2.5); }
function createBomb() { return createItem(40, 1.5); }

function ensureAmount(array, target, createFn) {
    let attempts = 0;
    while (array.length < target && attempts < 20) {
        const item = createFn();
        if (item) array.push(item);
        attempts++;
    }
}

function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function checkDifficulty() {
    if (score >= 50000) {
        pizzas = []; badpizzas = []; bombs = []; extraLives = [];
        showVictory();
        return;
    }

    const progress = score / 50000;
    const difficultyFactor = Math.sqrt(progress);

    const minPizzas = Math.floor(1 + difficultyFactor * 2);
    const maxPizzas = Math.floor(3 + difficultyFactor * 7);
    const targetPizzas = getRandomInt(minPizzas, maxPizzas);

    let targetBadpizzas = 0;
    if (score >= 50) {
        const maxBad = Math.floor(1 + difficultyFactor * 6);
        targetBadpizzas = getRandomInt(1, maxBad);
    }

    let targetBombs = 0;
    if (score >= 200) {
        const maxBombs = Math.max(1, Math.floor(1 + difficultyFactor * 5));
        const isSpecialEvent = Math.random() < 0.15;
        targetBombs = isSpecialEvent ? getRandomInt(1, 2) : getRandomInt(1, maxBombs);
    }

    let targetExtraLives = 0;
    if (score >= 25 && lives < 10) {
        const spawnChance = score >= 25000 ? 0.003 : 0.008;

        if (extraLives.length === 0 && Math.random() < spawnChance) {
            targetExtraLives = 1;
        } else {
            targetExtraLives = extraLives.length; 
        }
    }

    if (Math.random() < 0.8) {
        ensureAmount(pizzas, targetPizzas, createPizza);
    }

    if (score >= 50) ensureAmount(badpizzas, targetBadpizzas, createBadpizza);
    if (score >= 200) ensureAmount(bombs, targetBombs, createBomb);
    if (targetExtraLives > 0) ensureAmount(extraLives, targetExtraLives, createExtraLife);
}

function startGame() {
    setDisplay({ menu: 'none', bg: 'none', 'pause-trigger': 'flex' });
    UIFX.updateStreak(true);
    UIFX.dropCounter();
    UIFX.playStartSfx();
    isPlaying = true;
    
    if (Settings.music) bgMusic.play().catch(() => {});
    
    init();
    UIFX.animatePlayerEntrance(player, playerImg, canvas);
    for (let i = 0; i < 3; i++) createPizza();
    loop();
}

/*
--------------------------------------------------
  [+] LÓGICA DE MOVIMIENTO
--------------------------------------------------
*/

function startDrag(clientX) {
    if (!isPlaying || isPaused) return;
    if (clientX >= player.x && clientX <= player.x + player.w) {
        isDragging = true;
        dragOffset = clientX - player.x;
    }
}

function moveDrag(clientX) {
    if (!isPlaying || isPaused || !isDragging) return;
    updatePlayerX(clientX - dragOffset);
}

function updatePlayerX(newX) {
    player.x = newX;
    if (player.x < 0) player.x = 0;
    if (player.x > canvas.width - player.w) player.x = canvas.width - player.w;
    playerImg.style.left = player.x + 'px';
    if (!player.isEating && !player.isSick) {
        if (player.x > player.lastX + 0.5) {
            if (playerImg.src.indexOf(resources.playerWalk) === -1) playerImg.src = resources.playerWalk;
            playerImg.classList.remove('mirrored');
        } else if (player.x < player.lastX - 0.5) {
            if (playerImg.src.indexOf(resources.playerWalk) === -1) playerImg.src = resources.playerWalk;
            playerImg.classList.add('mirrored');
        }
        
        clearTimeout(player.animTimer);
        player.animTimer = setTimeout(() => {
            if(isPlaying && !player.isEating && !player.isSick) playerImg.src = resources.brutus;
        }, 150);
    }
    player.lastX = player.x;
}

function stopDrag() {
    isDragging = false;
}

function updateKeyboard() {
    if (!isPlaying || isPaused || isDragging) return;

    const dir = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    if (dir !== 0) {
        updatePlayerX(player.x + dir * keyboardSpeed);
    }
}

window.addEventListener('mousedown', (e) => startDrag(e.clientX));
window.addEventListener('mousemove', (e) => moveDrag(e.clientX));
window.addEventListener('mouseup', stopDrag);

window.addEventListener('touchstart', (e) => startDrag(e.touches[0].clientX));
window.addEventListener('touchmove', (e) => moveDrag(e.touches[0].clientX));
window.addEventListener('touchend', stopDrag);

window.addEventListener('keydown', (e) => { if (keys.hasOwnProperty(e.key)) keys[e.key] = true; });
window.addEventListener('keyup', (e) => { if (keys.hasOwnProperty(e.key)) keys[e.key] = false; });

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (e.repeat) return;
        if (isPlaying) {
            e.preventDefault();
            togglePause();
        }
        return;
    }

    if (keys.hasOwnProperty(e.key)) {
        e.preventDefault();
        keys[e.key] = true;
    }
});

window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key)) {
        keys[e.key] = false;
    }
});

window.addEventListener('blur', () => {
    keys.ArrowLeft = false;
    keys.ArrowRight = false;
});


/*
--------------------------------------------------
  [+] COMPORTAMIENTOS
--------------------------------------------------
*/

function triggerEatEffect() {
    new Audio(resources.sfxEat).play().catch(() => {});
    
    if (typeof Haptics !== 'undefined' && Settings.haptics) {Haptics.vibratePizza();}

    score++;
    counterEl.innerText = score.toLocaleString();
    counterEl.style.transform = "scale(1.18)";
    setTimeout(() => counterEl.style.transform = "scale(1)", 110);

    UIFX.updateStreak(false);
    UIFX.spawnPopup('+1 🍕 Yumm~', player.x + (player.w / 2), player.y + 10, 'accent');

    player.isEating = true;
    playerImg.src = resources.playerEat + "?t=" + Date.now(); 
    
    clearTimeout(player.eatTimer);
    player.eatTimer = setTimeout(() => {
        if(isPlaying) {
            player.isEating = false;
            playerImg.src = resources.brutus; 
        }
    }, 1205);
    checkDifficulty();
}

function triggerBadEatEffect() {
    new Audio(resources.error).play().catch(() => {});
    
    if (typeof Haptics !== 'undefined' && Settings.haptics) {Haptics.vibrateLose();}

    UIFX.updateStreak(true);
    UIFX.pulseLives('hit');
    UIFX.spawnPopup('-1 ❤️', player.x + (player.w / 2), player.y + 10, 'danger');
    
    player.isSick = true;
    playerImg.src = resources.playerSick + "?t=" + Date.now(); 
    
    clearTimeout(player.eatTimer);
    player.eatTimer = setTimeout(() => {
        if(isPlaying) {
            player.isSick = false;
            playerImg.src = resources.brutus; 
        }
    }, 1205); 
}

function triggerExtraLive() {
    new Audio(resources.success).play().catch(() => {});
    if (typeof Haptics !== 'undefined' && Settings.haptics) {Haptics.vibrateSuccess();}

    UIFX.pulseLives('heal');
    UIFX.spawnPopup('+1 ❤️', player.x + (player.w / 2), player.y + 10, 'success');
}

function triggerBombEffect() {
    const flash = document.getElementById('flash');
    flash.style.display = 'flex';
    flash.style.opacity = '1';
    new Audio(resources.explode).play().catch(() => {});
    
    if (typeof Haptics !== 'undefined' && Settings.haptics) { Haptics.vibrateExplode(); }

    UIFX.updateStreak(true);
    UIFX.pulseLives('hit');
    
    isPlaying = false;
    bgMusic.pause();
    endGame();
    
    setTimeout(() => {
        flash.style.opacity = '0';
    }, 500);
    
    setTimeout(() => {
        flash.style.display = 'none';
    }, 700);
}

/*
--------------------------------------------------
  [+] LÓGICA DE OBJECTOS
--------------------------------------------------
*/
function update() {
    if (score >= 50000) return;
    updateKeyboard();

    let currentBaseSpeed = baseSpeed + (score / 25000);
    if(currentBaseSpeed > 9) currentBaseSpeed = 9;

    let bR = player.w / hitbox.player.full;
    let b_hb = { 
        x: player.x + (hitbox.player.offX * bR), 
        y: player.y + (hitbox.player.offY * bR), 
        w: hitbox.player.w * bR, 
        h: hitbox.player.h * bR 
    };

    // 1. LÓGICA DE LAS PIZZAS BUENAS
    for (let i = pizzas.length - 1; i >= 0; i--) {
        let p = pizzas[i];
        
        p.history.push({ x: p.x, y: p.y });
        if (p.history.length > 4) p.history.shift();
        
        p.y += (currentBaseSpeed + p.speedOffset);
        
        if (p.y > canvas.height) {
            lives--;
            livesEl.innerText = "❤️ ".repeat(Math.max(0, lives));
            UIFX.updateStreak(true);
            UIFX.pulseLives('hit');
            UIFX.spawnPopup('-1 ❤️', p.x + (p.size / 2), canvas.height - 60, 'danger');
            new Audio(resources.error).play().catch(() => {});
            if (typeof Haptics !== 'undefined' && Settings.haptics) {Haptics.vibrateLose();}
            if (lives <= 0) return endGame();
            p.y = -100;
            p.x = Math.random() * (canvas.width - p.size);
            p.history = [];
        }
        
        let pR = p.size / hitbox.pizza.full;
        let p_hb = { x: p.x + (hitbox.pizza.offX * pR), y: p.y + (hitbox.pizza.offY * pR), w: hitbox.pizza.w * pR, h: hitbox.pizza.h * pR };
        
        if (p_hb.x < b_hb.x + b_hb.w && p_hb.x + p_hb.w > b_hb.x && p_hb.y < b_hb.y + b_hb.h && p_hb.y + p_hb.h > b_hb.y) {
            triggerEatEffect();
            if (score >= 50000) break; 
            p.y = -Math.random() * 600 - 100;
            p.x = Math.random() * (canvas.width - p.size);
            p.history = [];
        }
    }

    // 2. LÓGICA DE LAS PIZZAS MALAS (BADPIZZAS)
    for (let i = badpizzas.length - 1; i >= 0; i--) {
        let bp = badpizzas[i];
        
        bp.history.push({ x: bp.x, y: bp.y });
        if (bp.history.length > 4) bp.history.shift();
        
        bp.y += (currentBaseSpeed + bp.speedOffset);
        
        if (bp.y > canvas.height) {
            bp.y = -100;
            bp.x = Math.random() * (canvas.width - bp.size);
            bp.history = [];
        }
        
        let bpR = bp.size / hitbox.pizza.full;
        let bp_hb = { x: bp.x + (hitbox.pizza.offX * bpR), y: bp.y + (hitbox.pizza.offY * bpR), w: hitbox.pizza.w * bpR, h: hitbox.pizza.h * bpR };
        
        if (bp_hb.x < b_hb.x + b_hb.w && bp_hb.x + bp_hb.w > b_hb.x && bp_hb.y < b_hb.y + b_hb.h && bp_hb.y + bp_hb.h > b_hb.y) {
            triggerBadEatEffect();
            lives--;
            livesEl.innerText = "❤️ ".repeat(Math.max(0, lives));
            if (lives <= 0) return endGame();
            
            bp.y = -Math.random() * 600 - 100;
            bp.x = Math.random() * (canvas.width - bp.size);
            bp.history = [];
        }
    }
    
    for (let i = extraLives.length - 1; i >= 0; i--) {
        let el = extraLives[i];
        
        el.history.push({ x: el.x, y: el.y });
        if (el.history.length > 4) el.history.shift();
    
        el.y += (currentBaseSpeed + el.speedOffset);
        
        if (el.y > canvas.height) {
            extraLives.splice(i, 1);
            continue;
        }
        
        let el_hb = { x: el.x, y: el.y, w: el.size, h: el.size };
        
        if (el_hb.x < b_hb.x + b_hb.w && el_hb.x + el_hb.w > b_hb.x && el_hb.y < b_hb.y + b_hb.h && el_hb.y + el_hb.h > b_hb.y) {
            triggerExtraLive();
            if (lives < 10) {
                lives++;
                livesEl.innerText = "❤️ ".repeat(lives);
            }
            extraLives.splice(i, 1);
        }
    }
    
    for (let i = bombs.length - 1; i >= 0; i--) {
        let bm = bombs[i];
        
        bm.history.push({ x: bm.x, y: bm.y });
        if (bm.history.length > 4) bm.history.shift();
    
        bm.y += (currentBaseSpeed + bm.speedOffset);
        
        if (bm.y > canvas.height) {
            bombs.splice(i, 1);
            continue;
        }
        
        let bm_hb = { x: bm.x, y: bm.y, w: bm.size, h: bm.size };
        
        if (bm_hb.x < b_hb.x + b_hb.w && bm_hb.x + bm_hb.w > b_hb.x && bm_hb.y < b_hb.y + b_hb.h && bm_hb.y + bm_hb.h > b_hb.y) {
            triggerBombEffect();
            lives -= 5;
            livesEl.innerText = "❤️ ".repeat(Math.max(0, lives));
            
            bm.y = -Math.random() * 600 - 100;
            bm.x = Math.random() * (canvas.width - bm.size);
            bm.history = [];
        }
    }
}

function endGame() {
    isPlaying = false;
    bgMusic.pause();
    
    let antiguoRecord = parseInt(getRecord());
    const newRecordPill = document.getElementById('new-record-pill');
    if (score > antiguoRecord) {
        setRecord(score);
        if (newRecordPill) newRecordPill.style.display = 'inline-block';
    } else if (newRecordPill) {
        newRecordPill.style.display = 'none';
    }

    UIAnim.hide(document.getElementById('pause-trigger'));
    UIAnim.show(document.getElementById('game-over'), 'flex');
    
    const finalScoreEl = document.getElementById('final-score');
    if (score == 0) {
        finalScoreEl.style.display = 'none';
    } else {
        finalScoreEl.style.display = 'block';
        finalScoreEl.innerText = "🏆: " + score.toLocaleString() + " pizzas";
    }
    playerImg.style.display = 'none';
}

function loop() {
    if (!isPlaying) return;
    
    if (!isPaused) { 
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = false;
        
        for(let p of pizzas) {
            for(let j = 0; j < p.history.length; j++) {
                let pos = p.history[j];
                ctx.globalAlpha = (j + 1) / (p.history.length * 4);
                ctx.drawImage(imgPizza, Math.round(pos.x), Math.round(pos.y), p.size, p.size);
            }
            ctx.globalAlpha = 1.0;
            ctx.drawImage(imgPizza, Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
        
        for(let bp of badpizzas) {
            for(let j = 0; j < bp.history.length; j++) {
                let pos = bp.history[j];
                ctx.globalAlpha = (j + 1) / (bp.history.length * 4);
                ctx.drawImage(imgBadpizza, Math.round(pos.x), Math.round(pos.y), bp.size, bp.size);
            }
            ctx.globalAlpha = 1.0;
            ctx.drawImage(imgBadpizza, Math.round(bp.x), Math.round(bp.y), bp.size, bp.size);
        }
        
        ctx.font = "40px Arial";
        ctx.textBaseline = "top";
        for(let el of extraLives) {
            for(let j = 0; j < el.history.length; j++) {
                let pos = el.history[j];
                ctx.globalAlpha = (j + 1) / (el.history.length * 5);
                ctx.fillText("❤️", Math.round(pos.x), Math.round(pos.y));
            }
            ctx.globalAlpha = 1.0;
            ctx.fillText("❤️", Math.round(el.x), Math.round(el.y));
        }
        
        ctx.font = "40px Arial";
        ctx.textBaseline = "top";
        for(let bm of bombs) {
            for(let j = 0; j < bm.history.length; j++) {
                let pos = bm.history[j];
                ctx.globalAlpha = (j + 1) / (bm.history.length * 5);
                ctx.fillText("💣", Math.round(pos.x), Math.round(pos.y));
            }
            ctx.globalAlpha = 1.0;
            ctx.fillText("💣", Math.round(bm.x), Math.round(bm.y));
        }
        
        checkDifficulty();
        update();
    }
    requestAnimationFrame(loop);
}

function togglePause() {
    if (!isPlaying) return;
    
    isPaused = !isPaused;
    const overlay = document.getElementById('pause-overlay');
    
    if (isPaused) {
        UIAnim.show(overlay, 'flex');
        bgMusic.pause();
    } else {
        UIAnim.hide(overlay);
        if (Settings.music) {
            bgMusic.play().catch(() => {});
        }
    }
}

function showVictory() {
    bgMusic.pause();
    localStorage.removeItem('recordBrutus');
    const pauseBtn = document.getElementById('pause-trigger');
    if (pauseBtn) UIAnim.hide(pauseBtn);
    
    setTimeout(() => {
        isPlaying = false;
        UIAnim.show(document.getElementById('victory-screen'), 'flex');
        playerImg.style.display = 'none';
    }, 5000);
}

/*
--------------------------------------------------
  [+] SISTEMA DE RECORD
--------------------------------------------------
*/

function setRecord(valor) { localStorage.setItem('recordBrutus', valor); }
function getRecord() { return localStorage.getItem('recordBrutus') || 0; }

/*
--------------------------------------------------
  [+] AJUSTES
--------------------------------------------------
*/

function Fullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            console.log(`[!] Failed ${err.message}`);
        });
    } else {
        document.exitFullscreen();
    }
}

/*
--------------------------------------------------
  [+] RÉCORD EN MENÚ
--------------------------------------------------
*/

window.addEventListener('load', () => {
    init();
    const recordEl = document.getElementById('menu-record');
    if (!recordEl) return;

    const recordGuardado = getRecord();
    const numRecord = parseInt(recordGuardado);
    if (numRecord > 0 && numRecord < 50000) {
        recordEl.innerText = "🏆: " + numRecord.toLocaleString();
        recordEl.style.display = "block";
    } else {
        recordEl.style.display = "none";
    }
});

window.onresize = init;

function getFreePizzas() {
    document.title = "Brutus Eating 2 - Error";
    document.body.innerHTML = `<div class="overlay is-visible">
            <h1 style="color: var(--danger);">Game Crashed!</h1>
            <p>Se produjo un problema mientras se ejecutaba este comando, haz clic en ▶️ para ver un tutorial de sobre como solucionar el problema.</p>
            <button class="button-circle right-down" onclick="window.location.href='https://youtu.be/lqvu0EQDQj8'">▶️</button>
            </div>`; 
    localStorage.removeItem('recordBrutus');        
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js', { scope: '/brutus-eating-2/' })
            .catch(err => console.log('[-] Failed:', err));
    });
}

function gay() {
    window.alert("Are you gay?");
}

function edwintoons() {
    window.open("https://www.youtube.com/@EdwinToons", "_blank", "noopener,noreferrer");
}

document.addEventListener('DOMContentLoaded', () => {
    const englishOption = document.querySelector('.lang-option[data-value="en"]');
    const allLangOptions = document.querySelectorAll('.lang-option');
    const titleElement = document.querySelector('h1[name-be2]');

    if (!titleElement) return;

    // Título base guardado en el atributo
    const defaultTitle = titleElement.getAttribute('name-be2') || "Brutus Eating 2";
    
    let clickCount = 0;
    let timer = null;
    let eggActivationCount = 0; // Contador de cuántas veces se ha activado el Easter Egg

    // Nivel 1: Correcciones gramaticales graciosas
    const grammarEasterEggs = [
        "Brutus Eats 2",
        "Eat, Brutus! 2",
        "Feast of Brutus 2",
        "Brutus is eating 2 😺",
        "Brutus is eating right now! Number two."
    ];

    // Nivel 2: Quejas de un nativo enfadado (cuando insisten demasiado)
    const annoyedResponses = [
        "idk",
        "No",
        "STOP!",
        "S-T-O-P!",
        "Are you serious?",
        "Bro, please stop clicking",
        "That's literally not even a title anymore...",
        "Whatever, call it whatever you want!",
        ". . .",
        "Meow...? 😿",
        "I'm done",
        "NO GOD, PLEASE NO!"
    ];

    // 1. Escuchar los clics en la opción de Inglés para el Easter Egg
    if (englishOption) {
        englishOption.addEventListener('click', () => {
            clickCount++;

            if (clickCount === 1) {
                timer = setTimeout(() => {
                    clickCount = 0;
                }, 5000);
            }

            if (clickCount === 3) {
                clearTimeout(timer);
                clickCount = 0;
                eggActivationCount++; // Incrementamos el nivel de insistencia

                let newTitle = "";

                // Si lo activan más de 2 veces consecutivas, se activa el modo "quejas"
                if (eggActivationCount > 2) {
                    newTitle = annoyedResponses[Math.floor(Math.random() * annoyedResponses.length)];
                } else {
                    newTitle = grammarEasterEggs[Math.floor(Math.random() * grammarEasterEggs.length)];
                }

                titleElement.textContent = newTitle;

                // URLs limpias en consola
                console.log(
                    "%chttps://dictionary.cambridge.org/grammar/british-grammar/present-continuous",
                    "color: #888; text-decoration: underline; font-style: italic;"
                );
                console.log(
                    "%chttps://www.grammarly.com/blog/gerunds-and-participles/",
                    "color: #888; text-decoration: underline; font-style: italic;"
                );
            }
        });
    }

    // 2. Reiniciar el título y los contadores al seleccionar CUALQUIER otro idioma
    allLangOptions.forEach(option => {
        option.addEventListener('click', () => {
            const selectedLang = option.getAttribute('data-value');
            
            // Si el idioma elegido NO es inglés, restauramos la normalidad
            if (selectedLang !== 'en') {
                titleElement.textContent = defaultTitle;
                eggActivationCount = 0; // Reiniciamos el nivel de quejas
                clickCount = 0;
            }
        });
    });
});

(function ()
{
    const SURVIVAL_CONFIG =
    {
        easy:
        {
            label: "🏆",
            speedAdd: 0.0,
            maxSpeedCap: 9.0,
            bombUnlockSeconds: 0,
            badPizzaCount: 2,
            maxBombs: 1,
            multiHazardChance: 0.15
        },
        hard:
        {
            label: "🏆",
            speedAdd: 1.0,
            maxSpeedCap: 10.5,
            bombUnlockSeconds: 0,
            badPizzaCount: 3,
            maxBombs: 2,
            multiHazardChance: 0.35
        }
    };

    const ModeState =
    {
        mode: "classic",
        difficulty: "easy",
        elapsedSeconds: 0,
        lastFrameTime: 0,
        active: false,
        ended: false
    };

    function formatClock(sec)
    {
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    function getBest(diff)
    {
        return parseFloat(localStorage.getItem(`brutus_survival_best_${diff}`) || "0") || 0;
    }

    function saveBest(diff, sec)
    {
        const prev = getBest(diff);
        if (sec > prev)
        {
            localStorage.setItem(`brutus_survival_best_${diff}`, sec.toFixed(1));
            return true;
        }
        return false;
    }

    function updateBestPreview(root)
    {
        const preview = root.querySelector("#survival-best-preview");
        if (!preview) return;

        if (ModeState.mode !== "survival")
        {
            preview.style.display = "none";
            return;
        }

        const best = getBest(ModeState.difficulty);
        const label = SURVIVAL_CONFIG[ModeState.difficulty].label;
        preview.style.display = "block";
        preview.textContent = best > 0
            ? `(${label}): ${formatClock(best)}`
            : `(${label}): --:--`;
    }

    function syncMusic()
    {
        if (typeof bgMusic2 === "undefined" || !bgMusic2) return;
        const enabled = (typeof Settings === "undefined") || Boolean(Settings.music);
        bgMusic2.muted = !enabled;

        const play = ModeState.active && !ModeState.ended && enabled && !isPaused && isPlaying;
        if (play)
        {
            if (typeof bgMusic !== "undefined" && bgMusic) bgMusic.pause();
            bgMusic2.play().catch(() => {});
        }
        else
        {
            bgMusic2.pause();
        }
    }

    function clearNormals()
    {
        if (typeof pizzas !== "undefined") pizzas.length = 0;
        if (typeof extraLives !== "undefined") extraLives.length = 0;
    }

    function spawnHazards()
    {
        if (typeof badpizzas === "undefined" || typeof bombs === "undefined" || typeof createItem !== "function") return;
        clearNormals();

        const cfg = SURVIVAL_CONFIG[ModeState.difficulty] || SURVIVAL_CONFIG.easy;
        const unlocked = ModeState.elapsedSeconds >= cfg.bombUnlockSeconds;
        const gap = Math.max(95, ((typeof player !== "undefined" && player.w) ? player.w : 180) * 0.65);
        const extra = Math.random() < cfg.multiHazardChance ? 1 : 0;

        while (badpizzas.length < cfg.badPizzaCount + extra)
        {
            const item = createItem(70, 2.0);
            for (let i = 0; i < 12; i++)
            {
                if (!badpizzas.concat(bombs).some((h) => Math.abs(h.x - item.x) < gap)) break;
                item.x = Math.random() * Math.max(10, canvas.width - 70);
            }
            badpizzas.push(item);
        }

        if (!unlocked)
        {
            bombs.length = 0;
            return;
        }

        while (bombs.length < cfg.maxBombs + extra)
        {
            const item = createItem(40, 1.8);
            for (let i = 0; i < 12; i++)
            {
                if (!badpizzas.concat(bombs).some((h) => Math.abs(h.x - item.x) < gap)) break;
                item.x = Math.random() * Math.max(10, canvas.width - 40);
            }
            bombs.push(item);
        }
    }

    function dieInstant()
    {
        if (!ModeState.active || ModeState.ended) return;
        ModeState.ended = true;
        ModeState.active = false;

        if (typeof bgMusic2 !== "undefined" && bgMusic2)
        {
            bgMusic2.pause();
            bgMusic2.currentTime = 0;
        }
        if (typeof bgMusic !== "undefined" && bgMusic) bgMusic.pause();
        if (typeof lives !== "undefined") lives = 0;
        if (typeof isPlaying !== "undefined") window.isPlaying = false;

        const isNew = saveBest(ModeState.difficulty, ModeState.elapsedSeconds);
        if (typeof endGame === "function") endGame();

        const pill = document.getElementById("new-record-pill");
        if (pill && isNew) pill.style.display = "inline-block";

        const finalScore = document.getElementById("final-score");
        if (finalScore)
        {
            finalScore.style.display = "block";
            finalScore.innerText = `⏱️ ${formatClock(ModeState.elapsedSeconds)} (${SURVIVAL_CONFIG[ModeState.difficulty].label})`;
        }
    }

    function launch(mode)
    {
        ModeState.mode = mode;
        ModeState.elapsedSeconds = 0;
        ModeState.lastFrameTime = performance.now();
        ModeState.ended = false;
        ModeState.active = (mode === "survival");

        const livesEl = document.getElementById("lives-display");
        const counter = document.getElementById("counter");
        if (livesEl) livesEl.style.display = ModeState.active ? "none" : "flex";
        if (counter) counter.textContent = ModeState.active ? "00:00" : "0";

        if (typeof window.__origStart === "function") window.__origStart();

        if (ModeState.active)
        {
            if (typeof lives !== "undefined") lives = 1;
            if (typeof bgMusic2 !== "undefined" && bgMusic2) bgMusic2.currentTime = 0;
            syncMusic();
            spawnHazards();
        }
        else if (typeof bgMusic2 !== "undefined" && bgMusic2)
        {
            bgMusic2.pause();
            bgMusic2.currentTime = 0;
        }
    }

    function init()
    {
        const overlay = document.getElementById("mode-overlay");
        const root = overlay || document.getElementById("mode-selector") || document;
        const card = overlay ? overlay.querySelector(".glass-card") : root;

        if (card && !document.getElementById("btn-top-survival-play"))
        {
            const topPlay = document.createElement("button");
            topPlay.id = "btn-top-survival-play";
            topPlay.type = "button";
            topPlay.className = "button-play-hero";
            topPlay.textContent = "▶️";
            topPlay.style.marginBottom = "10px";
            topPlay.addEventListener("click", () => launch("survival"));
            card.insertBefore(topPlay, card.firstChild);
        }

        const btnClassic = root.querySelector("#btn-mode-classic");
        const btnSurvival = root.querySelector("#btn-mode-survival");
        const diffBox = root.querySelector("#difficulty-selector");
        const diffBtns = root.querySelectorAll(".diff-btn");
        const btnConfirm = root.querySelector("#btn-mode-confirm");
        const btnCancel = root.querySelector("#btn-mode-cancel");

        btnClassic?.addEventListener("click", () =>
        {
            ModeState.mode = "classic";
            btnClassic.classList.add("selected");
            btnSurvival?.classList.remove("selected");
            if (diffBox) diffBox.style.display = "none";
            updateBestPreview(root);
        });

        btnSurvival?.addEventListener("click", () =>
        {
            ModeState.mode = "survival";
            btnSurvival.classList.add("selected");
            btnClassic?.classList.remove("selected");
            if (diffBox) diffBox.style.display = "flex";
            updateBestPreview(root);
        });

        diffBtns.forEach((b) => b.addEventListener("click", () =>
        {
            diffBtns.forEach((x) => x.classList.remove("selected"));
            b.classList.add("selected");
            ModeState.difficulty = b.dataset.diff === "hard" ? "hard" : "easy";
            updateBestPreview(root);
        }));

        btnCancel?.addEventListener("click", () =>
        {
            if (typeof UIAnim !== "undefined" && UIAnim.hide) {
                UIAnim.hide(overlay);
            } else {
                if (overlay) overlay.style.display = "none";
            }
        });

        btnConfirm?.addEventListener("click", () =>
        {
            if (typeof UIAnim !== "undefined" && UIAnim.hide) {
                UIAnim.hide(overlay, () => launch(ModeState.mode));
            }
            else
            {
                if (overlay) overlay.style.display = "none";
                launch(ModeState.mode);
            }
        });
        
        if (typeof window.startGame === "function" && window.startGame !== openPicker)
        {
            window.__origStart = window.startGame;
        }

        function openPicker()
        {
            updateBestPreview(root);
            if (overlay) {
                if (typeof UIAnim !== "undefined" && UIAnim.show) {
                    UIAnim.show(overlay, "flex");
                } else {
                    overlay.style.display = "flex";
                    overlay.style.opacity = "1";
                }
            }
            else {
                launch("survival");
            }
        }
        window.startGame = openPicker;

        if (typeof window.update === "function" && !window.__origUpdate)
        {
            window.__origUpdate = window.update;
            window.update = function ()
            {
                const now = performance.now();
                const dt = ModeState.lastFrameTime ? (now - ModeState.lastFrameTime) / 1000 : 0;
                ModeState.lastFrameTime = now;

                if (ModeState.active && !ModeState.ended && isPlaying && !isPaused)
                {
                    ModeState.elapsedSeconds += Math.min(dt, 0.1);
                    const counter = document.getElementById("counter");
                    if (counter) counter.textContent = formatClock(ModeState.elapsedSeconds);

                    const cfg = SURVIVAL_CONFIG[ModeState.difficulty];
                    const prevSpeed = baseSpeed;
                    baseSpeed = Math.min(cfg.maxSpeedCap, 5.5 + cfg.speedAdd);
                    spawnHazards();
                    const out = window.__origUpdate.apply(this, arguments);
                    baseSpeed = prevSpeed;
                    return out;
                }
                return window.__origUpdate.apply(this, arguments);
            };
        }

        if (typeof window.triggerBadEatEffect === "function" && !window.__origBad)
        {
            window.__origBad = window.triggerBadEatEffect;
            window.triggerBadEatEffect = function ()
            {
                window.__origBad.apply(this, arguments);
                if (ModeState.active) dieInstant();
            };
        }

        if (typeof window.triggerBombEffect === "function" && !window.__origBomb)
        {
            window.__origBomb = window.triggerBombEffect;
            window.triggerBombEffect = function ()
            {
                const out = window.__origBomb.apply(this, arguments);
                if (ModeState.active) dieInstant();
                return out;
            };
        }

        if (typeof Settings !== "undefined" && typeof Settings.applySettings === "function" && !window.__origApply)
        {
            window.__origApply = Settings.applySettings.bind(Settings);
            Settings.applySettings = function ()
            {
                const out = window.__origApply.apply(this, arguments);
                syncMusic();
                return out;
            };
        }

        if (typeof window.togglePause === "function" && !window.__origPause)
        {
            window.__origPause = window.togglePause;
            window.togglePause = function ()
            {
                const out = window.__origPause.apply(this, arguments);
                setTimeout(syncMusic, 0);
                return out;
            };
        }

        if (typeof window.endGame === "function" && !window.__origEnd)
        {
            window.__origEnd = window.endGame;
            window.endGame = function ()
            {
                if (typeof bgMusic2 !== "undefined" && bgMusic2)
                {
                    bgMusic2.pause();
                    bgMusic2.currentTime = 0;
                }
                return window.__origEnd.apply(this, arguments);
            };
        }
    }

    window.addEventListener("load", init);
})();

(function () {
    let alerted = false;
    let lastTime = 0;
    let samples = [];

    function stop() {
        if (typeof isPlaying !== "undefined" && isPlaying) {
            if (typeof isPaused !== "undefined" && !isPaused) {
                if (typeof togglePause === "function") {
                    togglePause();
                } else {
                    isPaused = true;
                }
            }
        }
    }

    function triggerFastGameAlert() {
        if (alerted) return;
        alerted = true;

        stop();
        window.alert(
            "Your monitor has a refresh rate above 60Hz, which may affect your gameplay experience."
        );
        console.warn("[!] Your monitor has a refresh rate above 60Hz, which may affect your gameplay experience.")
    }

    function monitorSpeed(now) {
        if (!alerted) {
            if (lastTime > 0) {
                const deltaMs = now - lastTime;
                if (deltaMs > 0 && deltaMs < 200) {
                    samples.push(deltaMs);
                    if (samples.length > 30) samples.shift();

                    if (samples.length >= 15) {
                        const avgMs = samples.reduce((a, b) => a + b, 0) / samples.length;
                        if (avgMs < 13.3) {
                            triggerFastGameAlert();
                            return;
                        }
                    }
                }
            }
            lastTime = now;
            requestAnimationFrame(monitorSpeed);
        }
    }

    if (typeof window.update === "function" && !window.__speedGuardWrappedUpdate) {
        const origUpdate = window.update;
        window.__speedGuardWrappedUpdate = true;
        let lastUpdate = 0;
        let fastHits = 0;

        window.update = function () {
            const now = performance.now();
            if (!alerted && typeof isPlaying !== "undefined" && isPlaying && typeof isPaused !== "undefined" && !isPaused) {
                if (lastUpdate > 0) {
                    const diff = now - lastUpdate;
                    if (diff > 0 && diff < 13) {
                        fastHits++;
                        if (fastHits >= 15) {
                            triggerFastGameAlert();
                        }
                    } else {
                        fastHits = Math.max(0, fastHits - 1);
                    }
                }
                lastUpdate = now;
            }
            return origUpdate.apply(this, arguments);
        };
    }

    requestAnimationFrame(monitorSpeed);
})();