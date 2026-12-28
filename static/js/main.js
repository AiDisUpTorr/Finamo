// 1:1 Ambient Currency Bubbles & Accessible Mobile Menu
(function () {
    const container = document.getElementById('bubbleField');
    if (container && container.children.length === 0) {
        const symbols = ['₹', '$', '€', '£', '¥'];
        const presets = [
            { left: '6%', size: 58, dur: 22, delay: -2, blur: 0.5, op: 0.45, drift: '28px' },
            { left: '16%', size: 84, dur: 28, delay: -12, blur: 2, op: 0.32, drift: '-22px' },
            { left: '28%', size: 48, dur: 19, delay: -7, blur: 0, op: 0.52, drift: '18px' },
            { left: '41%', size: 70, dur: 25, delay: -15, blur: 1.5, op: 0.34, drift: '-30px' },
            { left: '54%', size: 52, dur: 21, delay: -4, blur: 0.5, op: 0.46, drift: '24px' },
            { left: '66%', size: 92, dur: 31, delay: -18, blur: 2.5, op: 0.28, drift: '-20px' },
            { left: '77%', size: 56, dur: 20, delay: -9, blur: 0, op: 0.5, drift: '26px' },
            { left: '88%', size: 76, dur: 27, delay: -1, blur: 1.5, op: 0.36, drift: '-26px' },
            { left: '12%', size: 44, dur: 23, delay: -16, blur: 0.8, op: 0.4, drift: '20px' },
            { left: '48%', size: 64, dur: 26, delay: -20, blur: 1.8, op: 0.3, drift: '-16px' },
            { left: '72%', size: 46, dur: 18, delay: -11, blur: 0, op: 0.48, drift: '22px' },
            { left: '93%', size: 60, dur: 24, delay: -6, blur: 1, op: 0.38, drift: '-18px' }
        ];

        presets.forEach(function (p, idx) {
            const el = document.createElement('div');
            el.className = 'currency-bubble';
            el.textContent = symbols[idx % symbols.length];
            el.style.left = p.left;
            el.style.width = p.size + 'px';
            el.style.height = p.size + 'px';
            el.style.fontSize = Math.round(p.size * 0.42) + 'px';
            el.style.animationDuration = p.dur + 's';
            el.style.animationDelay = p.delay + 's';
            el.style.filter = 'blur(' + p.blur + 'px)';
            el.style.setProperty('--bubble-opacity', p.op);
            el.style.setProperty('--drift-x', p.drift);
            container.appendChild(el);
        });
    }

    const menuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    if (menuBtn && mobileMenu) {
        function closeMobileMenu() {
            mobileMenu.classList.add('hidden');
            menuBtn.setAttribute('aria-expanded', 'false');
        }

        if (!document.getElementById('tutorialModal')) {
            menuBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                const isHidden = mobileMenu.classList.toggle('hidden');
                menuBtn.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
            });
            mobileMenu.querySelectorAll('a, button').forEach(function (el) {
                el.addEventListener('click', closeMobileMenu);
            });
        }

        document.addEventListener('click', function (e) {
            if (
                !mobileMenu.classList.contains('hidden') &&
                !mobileMenu.contains(e.target) &&
                !menuBtn.contains(e.target)
            ) {
                closeMobileMenu();
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !mobileMenu.classList.contains('hidden')) {
                closeMobileMenu();
            }
        });
    }
})();


// CSP-safe confirmation handler & Wealth Asset/Liability category filter
(function () {
    document.querySelectorAll('form[data-confirm]').forEach(function (form) {
        form.addEventListener('submit', function (e) {
            const msg = form.getAttribute('data-confirm') || 'Are you sure?';
            if (!window.confirm(msg)) {
                e.preventDefault();
            }
        });
    });

    const typeSelect = document.getElementById('wealthTypeSelect');
    const catSelect = document.getElementById('wealthCategorySelect');
    if (typeSelect && catSelect) {
        const allOptions = Array.from(catSelect.querySelectorAll('option'));
        function syncWealthCategories() {
            const chosenType = typeSelect.value;
            let firstMatch = null;
            allOptions.forEach(function (opt) {
                const matches = opt.getAttribute('data-type') === chosenType;
                opt.hidden = !matches;
                opt.disabled = !matches;
                if (matches && !firstMatch) {
                    firstMatch = opt.value;
                }
            });
            const currentOpt = catSelect.selectedOptions[0];
            if (!currentOpt || currentOpt.disabled) {
                if (firstMatch) catSelect.value = firstMatch;
            }
        }
        typeSelect.addEventListener('change', syncWealthCategories);
        syncWealthCategories();
    }
})();


// Interactive Budget Threshold Slider, Existing Cap Pre-Fill & Password Strength Meter
(function () {
    const threshRange = document.getElementById('budgetThresholdRange');
    const threshLabel = document.getElementById('budgetThresholdLabel');
    const budgetCat = document.getElementById('b-cat');
    const budgetLimit = document.getElementById('b-limit');

    function setThresholdVal(val) {
        if (threshRange && threshLabel) {
            threshRange.value = String(val);
            threshLabel.textContent = val + '%';
        }
    }

    if (threshRange && threshLabel) {
        threshRange.addEventListener('input', function () {
            threshLabel.textContent = threshRange.value + '%';
        });
    }

    if (budgetCat && budgetLimit) {
        function syncSelectedBudgetCategory() {
            const opt = budgetCat.selectedOptions[0];
            if (!opt) return;
            const existingLimit = opt.getAttribute('data-limit');
            const existingThresh = opt.getAttribute('data-threshold');
            if (existingLimit) {
                budgetLimit.value = existingLimit;
                if (existingThresh) setThresholdVal(existingThresh);
            }
        }

        budgetCat.addEventListener('change', syncSelectedBudgetCategory);

        document.querySelectorAll('[data-edit-budget]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const cat = btn.getAttribute('data-category');
                const lim = btn.getAttribute('data-limit');
                const thr = btn.getAttribute('data-threshold');
                if (cat) budgetCat.value = cat;
                if (lim) budgetLimit.value = lim;
                if (thr) setThresholdVal(thr);
                budgetLimit.focus();
            });
        });
    }

    const newPass = document.getElementById('new-pass');
    const strengthBar = document.getElementById('passStrengthBar');
    if (newPass && strengthBar) {
        newPass.addEventListener('input', function () {
            const val = newPass.value || '';
            let score = 0;
            if (val.length >= 8) score += 35;
            if (val.length >= 12) score += 25;
            if (/[A-Z]/.test(val) && /[0-9]/.test(val)) score += 20;
            if (/[^A-Za-z0-9]/.test(val)) score += 20;
            strengthBar.style.width = Math.min(100, score) + '%';
        });
    }
})();
