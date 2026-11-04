layui.define(['jquery'], function (exports) {
	"use strict";

	var $ = layui.$;

	var MOD_NAME = 'lang';
	var STORAGE_KEY = 'hui-lang';
	var DEFAULT_LANG = 'zh-CN';
	var CHANGE_EVENT = 'hui:langchange';

	/**
	 * 词条表：仅覆盖框架外壳（顶栏 / 标签页 / 菜单 / 消息中心 / 主题面板 / 登录注册），
	 * 业务页面文案请在自己的页面里用 lang.add() 追加，避免与框架词条耦合。
	 */
	var locales = {
		'zh-CN': {
			common: {
				home: '首页',
				initFailed: '初始化失败：{message}，请检查配置后刷新页面。',
				configEmpty: '配置文件为空：{path}',
				configFailed: '配置文件加载失败：{path}（Status: {status}）',
				unsupportedMenu: '不支持的菜单地址'
			},
			header: {
				collapseMenu: '折叠菜单',
				expandMenu: '展开菜单',
				refreshPage: '刷新当前页',
				searchMenu: '搜索菜单',
				fullscreen: '全屏',
				exitFullscreen: '退出全屏',
				userMenu: '用户菜单',
				themeSetting: '主题设置',
				profile: '基本资料',
				logout: '注销登录',
				switchLang: '切换语言'
			},
			tab: {
				closeCurrent: '关闭当前',
				closeOther: '关闭其他',
				closeAll: '关闭全部',
				closeTab: '关闭标签',
				cannotClose: '当前页面不允许关闭',
				maxLimit: '最多打开 {n} 个标签页',
				scrollLeft: '向左滚动',
				scrollRight: '向右滚动',
				tabActions: '标签操作',
				unsupportedUrl: '不支持的页面地址',
				loadFailed: 'Status:{status}，{statusText}，请稍后再试！'
			},
			menu: {
				empty: '目录为空',
				loadFailed: '菜单加载失败，请检查数据地址或网络后重试。'
			},
			search: {
				placeholder: '搜索菜单',
				noData: '暂 无 信 息',
				select: '选择',
				confirm: '确定',
				close: '关闭'
			},
			message: {
				center: '消息中心',
				empty: '暂无内容',
				unavailable: '消息服务不可用'
			},
			setting: {
				themeColor: '主题颜色',
				menuStyle: '菜单风格',
				headerStyle: '顶栏风格',
				menuDark: '黑',
				auto: '跟随主题',
				menuLight: '白',
				menuSplit: '菜单分割',
				multiTab: '多选项卡',
				banner: '通栏布局',
				footer: '开启页脚',
				darkMode: '夜间模式',
				moreSettings: '更多设置'
			},
			login: {
				title: '登录 - Hui Admin',
				tagline: '开 箱 即 用 的 中 后 台 前 端 模 板',
				otherMethods: '其他方式',
				captchaWrong: '验证码不正确',
				success: '登录成功',
				registerSuccess: '注册成功，请登录',
				account: '账户',
				password: '密码',
				confirmPassword: '确认密码',
				captcha: '验证码',
				captchaRefresh: '看不清？点击刷新',
				captchaAria: '图形验证码，点击或按回车刷新',
				passwordMismatch: '两次输入的密码不一致',
				remember: '记住账户',
				submit: '登 录',
				registerEntry: '注册账号',
				registerTitle: '注册 - Hui Admin',
				registerTagline: '创 建 账 户 ， 开 始 使 用 Hui Admin',
				haveAccount: '已有账号？',
				registerSubmit: '注 册',
				backToLogin: '返回登录',
					enterHint: '在账户、密码或验证码输入框内按 Enter 即可登录',
					registerEnterHint: '在账户、密码或验证码输入框内按 Enter 即可注册',
					toDarkMode: '切换到夜间模式',
					toLightMode: '切换到浅色模式'
			}
		},
		'en-US': {
			common: {
				home: 'Home',
				initFailed: 'Initialization failed: {message}. Check the configuration and reload the page.',
				configEmpty: 'Configuration file is empty: {path}',
				configFailed: 'Failed to load configuration: {path}',
				unsupportedMenu: 'Unsupported menu address'
			},
			header: {
				collapseMenu: 'Collapse menu',
				expandMenu: 'Expand menu',
				refreshPage: 'Refresh current page',
				searchMenu: 'Search menu',
				fullscreen: 'Fullscreen',
				exitFullscreen: 'Exit fullscreen',
				userMenu: 'User menu',
				themeSetting: 'Theme settings',
				profile: 'Profile',
				logout: 'Sign out',
				switchLang: 'Switch language'
			},
			tab: {
				closeCurrent: 'Close current',
				closeOther: 'Close others',
				closeAll: 'Close all',
				closeTab: 'Close tab',
				cannotClose: 'This page cannot be closed',
				maxLimit: 'At most {n} tabs can be opened',
				scrollLeft: 'Scroll left',
				scrollRight: 'Scroll right',
				tabActions: 'Tab actions',
				unsupportedUrl: 'Unsupported page address',
				loadFailed: 'Status:{status}, {statusText}. Please try again later!'
			},
			menu: {
				empty: 'Empty',
				loadFailed: 'Failed to load the menu. Check the data address or your network and retry.'
			},
			search: {
				placeholder: 'Search menu',
				noData: 'NO RESULTS',
				select: 'Select',
				confirm: 'Confirm',
				close: 'Close'
			},
			message: {
				center: 'Messages',
				empty: 'No messages',
				unavailable: 'Message service unavailable'
			},
			setting: {
				themeColor: 'Theme color',
				menuStyle: 'Menu style',
				headerStyle: 'Header style',
				menuDark: 'Dark',
				auto: 'Follow theme',
				menuLight: 'Light',
				menuSplit: 'Split menu',
				multiTab: 'Multiple tabs',
				banner: 'Banner layout',
				footer: 'Show footer',
				darkMode: 'Dark mode',
				moreSettings: 'More settings'
			},
			login: {
				title: 'Sign in - Hui Admin',
				tagline: 'A ready-to-use admin template for mid/back-end projects',
				otherMethods: 'Other options',
				captchaWrong: 'Incorrect captcha',
				success: 'Signed in',
				registerSuccess: 'Registered. Please sign in.',
				account: 'Account',
				password: 'Password',
				confirmPassword: 'Confirm password',
				captcha: 'Captcha',
				captchaRefresh: "Can't read? Click to refresh",
				captchaAria: 'Image captcha, click or press Enter to refresh',
				passwordMismatch: 'The two passwords do not match',
				remember: 'Remember me',
				submit: 'Sign in',
				registerEntry: 'Create account',
				registerTitle: 'Sign up - Hui Admin',
				registerTagline: 'Create an account to start using Hui Admin',
				haveAccount: 'Already have an account?',
				registerSubmit: 'Sign up',
				backToLogin: 'Back to sign in',
					enterHint: 'Press Enter in the account, password or captcha field to sign in',
					registerEnterHint: 'Press Enter in the account, password or captcha field to sign up',
					toDarkMode: 'Switch to dark mode',
					toLightMode: 'Switch to light mode'
			}
		}
	};

	var ALIASES = {
		'zh': 'zh-CN', 'zh_cn': 'zh-CN', 'zh-cn': 'zh-CN', 'cn': 'zh-CN', 'chinese': 'zh-CN',
		'en': 'en-US', 'en_us': 'en-US', 'en-us': 'en-US', 'english': 'en-US'
	};

	function normalize(lang) {
		var key = String(lang || '').toLowerCase().replace('_', '-');
		if (ALIASES[key]) return ALIASES[key];
		var exact = Object.keys(locales).filter(function (name) { return name.toLowerCase() === key; })[0];
		return exact || DEFAULT_LANG;
	}

	function dig(dict, key) {
		if (!dict) return null;
		var parts = String(key).split('.');
		var node = dict;
		for (var i = 0; i < parts.length; i++) {
			if (node == null || typeof node !== 'object' || !(parts[i] in node)) return null;
			node = node[parts[i]];
		}
		return typeof node === 'string' || typeof node === 'number' ? node : null;
	}

	function interpolate(text, params) {
		if (!params) return text;
		return String(text).replace(/\{(\w+)\}/g, function (match, name) {
			return params[name] === undefined || params[name] === null ? match : params[name];
		});
	}

	var lang = {

		/** 当前语言 */
		lang: DEFAULT_LANG,

		/** 词条表，业务可通过 add() 扩展 */
		locales: locales,

		/**
		 * 读取词条，未命中时回退到默认语言，仍未命中返回 key 本身
		 */
		t: function (key, params) {
			var val = dig(locales[this.lang], key);
			if (val === null) val = dig(locales[DEFAULT_LANG], key);
			if (val === null) return key;
			return interpolate(val, params);
		},

		has: function (key) {
			return dig(locales[this.lang], key) !== null || dig(locales[DEFAULT_LANG], key) !== null;
		},

		get: function () {
			return this.lang;
		},

		/**
		 * 合并词条：lang.add('en-US', { common: { home: 'Dashboard' } })
		 */
		add: function (lang, dict) {
			var name = normalize(lang);
			locales[name] = $.extend(true, {}, locales[name] || {}, dict || {});
			if (name === this.lang) this.apply();
			return this;
		},

		/**
		 * 切换语言并同步 localStorage / html[lang] / data-i18n 节点
		 * @param {string} lang  zh-CN / en-US（支持 en、zh 等别名）
		 * @param {boolean} silent 为 true 时不派发 hui:langchange
		 */
		set: function (lang, silent) {
			var name = normalize(lang);
			this.lang = name;
			try {
				localStorage.setItem(STORAGE_KEY, name);
			} catch (e) {
				console.warn('[hui.lang] 语言写入 localStorage 失败:', e);
			}
			document.documentElement.setAttribute('lang', name);
			$(document.body).attr('data-lang', name);
			this.apply();
			if (!silent) $(document).trigger(CHANGE_EVENT, { lang: name });
			return this;
		},

		toggle: function () {
			var names = Object.keys(locales);
			var next = names[(names.indexOf(this.lang) + 1) % names.length];
			return this.set(next);
		},

		/**
		 * 把 data-i18n / data-i18n-placeholder / data-i18n-title / data-i18n-aria 的词条写回 DOM
		 * @param {Element|jQuery} root 局部容器，业务页异步渲染后可传入自身根节点
		 */
		apply: function (root) {
			var scope = root ? $(root) : $(document);
			var self = this;
			scope.find('[data-i18n]').add(scope.filter('[data-i18n]')).each(function () {
				$(this).text(self.t($(this).attr('data-i18n')));
			});
			scope.find('[data-i18n-placeholder]').add(scope.filter('[data-i18n-placeholder]')).each(function () {
				$(this).attr('placeholder', self.t($(this).attr('data-i18n-placeholder')));
			});
			scope.find('[data-i18n-title]').add(scope.filter('[data-i18n-title]')).each(function () {
				$(this).attr('title', self.t($(this).attr('data-i18n-title')));
			});
			scope.find('[data-i18n-aria]').add(scope.filter('[data-i18n-aria]')).each(function () {
				$(this).attr('aria-label', self.t($(this).attr('data-i18n-aria')));
			});
			return this;
		}
	};

	/** 初始化：优先 localStorage，其次 html[lang]，最后默认语言；不派发变更事件 */
	(function boot() {
		var stored = null;
		try {
			stored = localStorage.getItem(STORAGE_KEY);
		} catch (e) { /* 隐私模式下忽略 */ }
		lang.lang = normalize(stored || document.documentElement.getAttribute('lang') || DEFAULT_LANG);
		document.documentElement.setAttribute('lang', lang.lang);
		if (document.body) $(document.body).attr('data-lang', lang.lang);
	})();

	exports(MOD_NAME, lang);
});
