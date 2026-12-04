layui.define(['jquery', 'tools', 'element', 'yaml', 'form', 'layer', 'lang', 'tabPage', 'menu', 'page', 'fullscreen', 'messageCenter', 'menuSearch'],
	function (exports) {
		"use strict";

		var $ = layui.jquery,
			form = layui.form,
			yaml = layui.yaml,
			page = layui.page,
			menu = layui.menu,
			layer = layui.layer,
			lang = layui.lang,
			tabPage = layui.tabPage,
			messageCenter = layui.messageCenter,
			menuSearch = layui.menuSearch,
			fullscreen = layui.fullscreen,
			tools = layui.tools;

		var configurationCache;

		var logout = function () { };

		var body = $('body');
		var settingLayerIndex = null;
		var settingEventsBound = false;

		/**
		 * @since 4.0.4（移植自 3.x 弹窗/打开方式方案）
		 *
		 * 按菜单 openType 统一分发打开方式：
		 *   tab（默认）/ _iframe / _component → 在框架内打开（openInFrame 回调）
		 *   _blank   → 新浏览器标签页
		 *   window   → 独立浏览器小窗口（居中、无工具栏）
		 *   layer    → 遮罩弹出层（iframe，90%）
		 *   drawer   → 右侧抽屉（iframe，450px）
		 *
		 * @param data         menu.click 回调数据 { menuOpenType, menuTitle, menuUrl, menuId ... }
		 * @param openInFrame  框架内打开的回调（tabPage/page.changePage）
		 * @returns boolean    是否由本函数直接处理（true 则不再进入框架内逻辑）
		 */
		function handleMenuNavigate(data, openInFrame) {
			// 兼容两种数据形态：menu.click 的 {menuOpenType,menuTitle,menuUrl} 与 menuSearch 的 {openType,title,url}
			var openType = data.menuOpenType || data.openType || 'tab';
			var url = data.menuUrl || data.url;
			var title = data.menuTitle || data.title;

			if (/^\s*(?:javascript|vbscript):/i.test(String(url || ''))) {
				layer.msg(lang.t('common.unsupportedMenu'), { icon: 2, time: 1200 });
				return true;
			}

			switch (openType) {
				case '_blank':
					// noopener 防止新窗口通过 window.opener 反向操作本页
					window.open(url, '_blank', 'noopener');
					return true;

				case 'window':
				case '_window': {
					var availW = window.screen.availWidth || screen.width;
					var availH = window.screen.availHeight || screen.height;
					var ww = Math.floor(availW * 0.9);
					var wh = Math.floor(availH * 0.9);
					var winLeft = Math.floor((window.screenX || window.screenLeft || 0) + (window.outerWidth - ww) / 2);
					var winTop = Math.floor((window.screenY || window.screenTop || 0) + (window.outerHeight - wh) / 2);
					window.open(url, '_blank',
						'titlebar=no,toolbar=no,location=no,menubar=no,resizable=yes,status=no,noopener,'
						+ 'width=' + ww + ',height=' + wh + ',left=' + winLeft + ',top=' + winTop);
					return true;
				}

				// 兼容旧命名（_layer/_window/_drawer）与新命名（layer/window/drawer）
				case 'layer':
				case '_layer':
					layer.open({
						type: 2,
						title: title || false,
						content: url,
						area: ['90%', '90%'],
						shadeClose: true
					});
					return true;

				case 'drawer':
				case '_drawer':
					layer.open({
						type: 2,
						title: title || false,
						content: url,
						area: ['450px', '100%'],
						offset: 'r',
						shadeClose: true,
						anim: -1
					});
					return true;

				default:
					openInFrame();
					return false;
			}
		}

		var pearAdmin = new function () {

			this.configuration = {};

			this.configurationPath = "hui.config.yml";

			this.instances = {};

			/**
			 * @since Pear Admin 4.0
			 *
			 * 获取 hui.config 配置（仅支持 YAML：config/hui.config.yml）
			 */
			this.configurationProvider = () => {
				return new Promise((resolve, reject) => {
					// 异步读取，避免同步 XHR 阻塞首屏；cache:false 确保配置更新后立即生效
					$.ajax({
						url: this.configurationPath,
						type: 'GET',
						dataType: 'text',
						cache: false
					}).done((text) => {
						try {
							var config = yaml.parse(text);
							if (!config) {
								reject(new Error(lang.t('common.configEmpty', { path: this.configurationPath })));
								return;
							}
							resolve(config);
						} catch (e) {
							reject(e);
						}
					}).fail((xhr) => {
						reject(new Error(lang.t('common.configFailed', {
							path: this.configurationPath,
							status: (xhr && xhr.status) || ''
						})));
					});
				})
			}

			/**
			 * @since Pear Admin 4.0
			 *
			 * 配置 hui.config 路径
			 */
			this.setConfigurationPath = (path) => {
				this.configurationPath = path;
			}

			/**
			 * @since Pear Admin 4.0
			 *
			 * 获取 hui.config 实现 [ implement ]
			 */
			this.setConfigurationProvider = (provider) => {
				this.configurationProvider = provider;
			}

			/**
			 * @since Pear Admin 4.0
			 *
			 * 获取 hui.config 配置
			 */
			this.getConfiguration = () => {
				return this.configuration;
			}

			/**
			 * @since Pear Admin 4.0
			 *
			 * Core Function.
			 *
			 * @param {*} options
			 */
			this.render = (options) => {
				if (options !== undefined) {
					pearAdmin.apply(options);
					return Promise.resolve(pearAdmin);
				}
				return this.configurationProvider().then((result) => {
					pearAdmin.apply(result);
					return pearAdmin;
				}).catch((error) => {
					pearAdmin.renderError(error);
				})
			}

			/**
			 * 配置加载/应用失败时的兜底提示，避免首屏一直停在 loading
			 */
			this.renderError = function (error) {
				console.error('[hui.admin] 初始化失败:', error);
				$(".loader-wrapper").fadeOut(200);
				var $content = $("#content");
				$content.empty().append($('<div class="pear-page-error"></div>')
					.text(lang.t('common.initFailed', { message: (error && error.message) || error })));
				$(".pear-cover").hide();
			}

			/**
			 * @since Pear Admin 4.0
			 *
			 * 启动构建
			 */
			this.apply = function (configuration) {
				configurationCache = configuration;
				pearAdmin.configuration = configuration;
				pearAdmin.logoRender(configuration);
				pearAdmin.menuRender(configuration);
				pearAdmin.menuSearchRender(configuration);
				pearAdmin.bodyRender(configuration);
				pearAdmin.messageCenterRender(configuration);
				pearAdmin.themeRender(configuration);
				pearAdmin.languageRender(configuration);
				pearAdmin.keepLoad(configuration);
				window.PearAdmin = pearAdmin;
				// 4.0.4 品牌更名：Hui Admin 为主别名，PearAdmin 保留以兼容既有业务页/社区代码
				window.HuiAdmin = pearAdmin;
			}

			/**
			 * @since Pear Admin 4.0
			 *
			 * 菜单搜索
			 */
			this.menuSearchRender = function (options) {
				menuSearch.render({
					elem: ".menuSearch",
					dataProvider: () => pearAdmin.instances.menu.cache(),
					select: (node) => {
						if (node.type == "1") {
							pearAdmin.instances.menu.selectItem(node.id);
							// 修复：原 _layer 分支引用了未定义的 data.title/data.url；统一走 handleMenuNavigate
							handleMenuNavigate(node, function () {
								if (isMuiltTab(options) === "true" ||
									isMuiltTab(options) === true) {
									pearAdmin.instances.tabPage.changePage({
										id: node.id,
										title: node.title,
										titleEn: node.titleEn,
										type: node.openType,
										url: node.url,
										close: true
									});
								} else {
									pearAdmin.instances.page.changePage({
										href: node.url,
										type: node.openType
									});
								}
							});
						}
					}
				})
			}

			/**
			 * @since Pear Admin 4.0
			 *
			 * 消息中心
			 */
			this.messageCenterRender = function (options) {
				pearAdmin.instances.messageCenter = messageCenter.render({
					elem: '.message',
					url: options.header.message,
					height: '250px'
				});
			}

			this.logoRender = function (param) {
				$(".layui-logo .logo").attr("src", param.logo.image);
				$(".layui-logo .title").text(param.logo.title);
			}

			/**
			 * @since Pear Admin 4.0
			 *
			 * 侧边菜单
			 */
			this.menuRender = function (param) {
				pearAdmin.instances.menu = menu.render({
					elem: 'side',
					async: param.menu.async,
					method: param.menu.method,
					control: isControl(param) === 'true' || isControl(param) === true ? 'control' : false,
					controlWidth: param.menu.controlWidth,
					accordion: param.menu.accordion,
					data: param.menu.data,
					url: param.menu.data,
					parseData: false,
					defaultMenu: 0,
					change: function () {
						compatible();
					},
					done: function () {
						pearAdmin.instances.menu.isCollapse = param.menu.collapse;
						pearAdmin.instances.menu.selectItem(param.menu.select);
						if (param.menu.collapse) {
							if ($(window).width() >= 768) {
								collapse()
							}
						}
					}
				});
			}

			/**
			 * @since Pear Admin 4.0
			 *
			 * 视图容器
			 */
			this.bodyRender = function (param) {

				body.on("click", ".layui-header .refresh", function () {
					pearAdmin.refresh();
				})

				if (isMuiltTab(param) === "true" || isMuiltTab(param) === true) {

					pearAdmin.instances.tabPage = tabPage.render({
						elem: 'content',
						session: param.tab.session,
						index: 0,
						tabMax: param.tab.max,
						preload: param.tab.preload,
						// 4.0.4：可选 DOM id 隔离（默认关闭，兼容存量页面）
						scopeId: param.tab.scopeId === true || param.tab.scopeId === "true",
						closeEvent: function (id) {
							pearAdmin.instances.menu.selectItem(id);
						},
						data: [{
							id: param.tab.index.id,
							url: param.tab.index.href,
							title: param.tab.index.title,
							titleEn: param.tab.index.titleEn,
							close: false
						}],
						success: function (id) {
							if (param.tab.session) {
								setTimeout(function () {
									pearAdmin.instances.menu.selectItem(id);
									pearAdmin.instances.tabPage.positionTab();
								}, 500)
							}
						}
					});

					pearAdmin.instances.tabPage.click(function (id) {
						if (!param.tab.keepState) {
							// 不保留状态：回收后台已登记页面，再重载目标页
							page.destroyAllExcept(id);
							pearAdmin.instances.tabPage.refresh(false);
						}
						pearAdmin.instances.tabPage.positionTab();
						pearAdmin.instances.menu.selectItem(id);
					})

					pearAdmin.instances.menu.click(function (dom, data) {
						handleMenuNavigate(data, function () {
							pearAdmin.instances.tabPage.changePage({
								id: data.menuId,
								title: data.menuTitle,
								titleEn: data.menuTitleEn,
								type: data.menuOpenType,
								url: data.menuUrl,
								close: true
							});
						});
						compatible();
					})

				} else {

					pearAdmin.instances.page = page.render({
						elem: 'content',
						title: lang.t('common.home'),
						url: param.tab.index.href,
						// 4.0.4：可选 DOM id 隔离（默认关闭，兼容存量页面）
						scopeId: param.tab.scopeId === true || param.tab.scopeId === "true"
					});

					pearAdmin.instances.menu.click(function (dom, data) {
						handleMenuNavigate(data, function () {
							pearAdmin.instances.page.changePage({ href: data.menuUrl, type: data.menuOpenType });
						});
						compatible()
					})
				}
			}

			this.keepLoad = function (param) {
				compatible()
				setTimeout(function () {
					$(".loader-wrapper").fadeOut(200);
				}, param.other.keepLoad)
			}

			/***
			 * @since Pear Admin 4.0
			 *
			 * 切换主题色
			 */
			this.changeTheme = function () {
				const variableKey = "--global-primary-color";
				const variableVal = localStorage.getItem("theme-color-color");
				document.documentElement.style.setProperty(variableKey, variableVal);
			}

			/**
			 * @since Pear Admin 4.0
			 *
			 * 主题配置
			 */
			this.themeRender = function (option) {
				if (option.theme.allowCustom === false) {
					$(".setting").remove();
				}
				var colorId = localStorage.getItem("theme-color");
				var currentColor = getColorById(colorId);
				localStorage.setItem("theme-color", currentColor.id);
				localStorage.setItem("theme-color-color", currentColor.color);
				localStorage.setItem("theme-color-second", currentColor.second);
				pearAdmin.changeTheme();

				var menu = localStorage.getItem("theme-menu");
				if (menu === null) {
					menu = option.theme.defaultMenu;
				} else {
					if (option.theme.allowCustom === false) {
						menu = option.theme.defaultMenu;
					}
				}

				var header = localStorage.getItem("theme-header");
				if (header === null) {
					header = option.theme.defaultHeader;
				} else {
					if (option.theme.allowCustom === false) {
						header = option.theme.defaultHeader;
					}
				}

				var banner = localStorage.getItem("theme-banner");
				if (banner === null) {
					banner = option.theme.banner;
				} else {
					if (option.theme.allowCustom === false) {
						banner = option.theme.banner;
					}
				}

				var autoHead = localStorage.getItem("auto-head");
				if (autoHead === null) {
					autoHead = option.other.autoHead;
				} else {
					if (option.theme.allowCustom === false) {
						autoHead = option.other.autoHead;
					}
				}

				var muiltTab = localStorage.getItem("muilt-tab");
				if (muiltTab === null) {
					muiltTab = option.tab.enable;
				} else {
					if (option.theme.allowCustom === false) {
						muiltTab = option.tab.enable;
					}
				}

				var control = localStorage.getItem("control");
				if (control === null) {
					control = option.menu.control;
				} else {
					if (option.theme.allowCustom === false) {
						control = option.menu.control;
					}
				}

				var footer = localStorage.getItem("footer");
				if (footer === null) {
					footer = option.other.footer;
				} else {
					if (option.theme.allowCustom === false) {
						footer = option.other.footer;
					}
				}

				var dark = localStorage.getItem("dark");
				if (dark === null) {
					dark = option.theme.dark;
				} else {
					if (option.theme.allowCustom === false) {
						dark = option.theme.dark;
					}
				}

				localStorage.setItem("muilt-tab", muiltTab);
				localStorage.setItem("theme-banner", banner);
				localStorage.setItem("theme-menu", menu);
				localStorage.setItem("footer", footer);
				localStorage.setItem("control", control);
				localStorage.setItem("theme-header", header);
				localStorage.setItem("auto-head", autoHead);
				localStorage.setItem("dark", dark);
				this.menuSkin(menu);
				this.headerSkin(header);
				this.bannerSkin(banner);
				this.switchTheme(dark);
				this.footer(footer);
			}

			this.footer = function (footer) {
				var bodyDOM = $(".pear-admin .layui-body");
				var footerDOM = $(".pear-admin .layui-footer");
				if (footer === true || footer === "true") {
					footerDOM.removeClass("close");
					bodyDOM.css("height", "calc(100% - 105px)");
				} else {
					footerDOM.addClass("close");
					bodyDOM.css("height", "calc(100% - 60px)");
				}
			}

			this.bannerSkin = function (theme) {
				var pearAdmin = $(".pear-admin");
				pearAdmin.removeClass("banner-layout");
				if (theme === true || theme === "true") {
					pearAdmin.addClass("banner-layout");
				}
			}

			this.switchTheme = function (checked) {
				var $pearAdmin = $(".pear-admin");
				var isDark = checked === true || checked === "true";
				$pearAdmin.removeClass("pear-admin-dark");
				document.documentElement.classList.remove("pear-admin-dark");
				if (isDark) {
					$pearAdmin.addClass("pear-admin-dark");
					document.documentElement.classList.add("pear-admin-dark");
					// 修复：暗色样式表改用相对 rootPath 的路径（原 '/admin/...' 在子路径部署/静态服务下 404）
					document.getElementById('layui-theme-dark-css').setAttribute('href', window.rootPath + '../../admin/css/layui-theme-dark.css')
				} else {
					document.getElementById('layui-theme-dark-css').removeAttribute('href')
				}
				$(document).trigger("hui-theme-change", { dark: isDark });
			}

			this.menuSkin = function (theme) {
				var pearAdmin = $(".pear-admin .layui-side");
				pearAdmin.removeClass("light-theme");
				pearAdmin.removeClass("dark-theme");
				pearAdmin.addClass(theme);
			}

			this.headerSkin = function (theme) {
				var pearAdmin = $(".pear-admin .layui-header");
				pearAdmin.removeClass("dark-theme");
				pearAdmin.removeClass("light-theme");
				pearAdmin.removeClass("auto-theme");
				pearAdmin.addClass(theme);
			}

			/**
			 * @since 4.0.16
			 *
			 * 语言切换：顶栏下拉选择语言，切换后同步外壳文案、菜单标题与标签页标题
			 */
			this.languageRender = function (options) {
				body.find('.language [lang-option]').off('click.huiLang').on('click.huiLang', function () {
					lang.set($(this).attr('lang-option'));
				});

				$(document).off('hui:langchange.huiAdmin').on('hui:langchange.huiAdmin', function () {
					lang.apply();
					markActiveLang();
					if (pearAdmin.instances.menu) {
						pearAdmin.instances.menu.refreshTitles();
					}
					if (pearAdmin.instances.tabPage) {
						pearAdmin.instances.tabPage.refreshTitles();
					}
					// 用户菜单项同时以 user-menu-title 作为标签标题，跟随可见文本更新
					body.find('.user .layui-nav-child a[user-menu-id]').each(function () {
						var title = $(this).text();
						var id = $(this).attr('user-menu-id');
						$(this).attr('user-menu-title', title);
						$(".layui-tab-title li[lay-id='" + id + "'] span.title").text(title);
					});
				});

				// 用户未手动切换过语言时，以配置的 other.language 为默认值；
				// 走一次正常切换流程，保证已渲染的菜单与标签页同步。
				var stored = null;
				try {
					stored = localStorage.getItem('hui-lang');
				} catch (e) { /* 隐私模式下忽略 */ }
				var configured = options && options.other && options.other.language;
				if (!stored && configured && lang.get() !== configured) {
					lang.set(configured);
				} else {
					lang.apply();
					markActiveLang();
				}
			}

			/**
			 * 在语言下拉里高亮当前语言
			 */
			function markActiveLang() {
				var current = lang.get();
				body.find('.language [lang-option]').each(function () {
					$(this).parent().toggleClass('layui-this', $(this).attr('lang-option') === current);
				});
			}

			/**
			 * 设置注销逻辑
			 *
			 * @param callback 实现
			 */
			this.logout = function (callback) {
				if (callback != undefined) {
					logout = callback;
				}
			}

			/**
			 * @since Pear Admin 4.0.3
			 *
			 * 刷新当前页面
			 */
			this.refresh = function () {
				var refreshBtn = $(".refresh a");
				refreshBtn.addClass("layui-anim layui-anim-rotate layui-anim-loop layui-icon-loading");
				refreshBtn.removeClass("layui-icon-refresh-1");
				if ((isMuiltTab(configurationCache) === "true" || isMuiltTab(configurationCache) === true) && pearAdmin.instances.tabPage) {
					pearAdmin.instances.tabPage.refresh(true);
				} else if (pearAdmin.instances.page) {
					pearAdmin.instances.page.refresh(true);
				}
				setTimeout(function () {
					refreshBtn.removeClass("layui-anim layui-anim-rotate layui-anim-loop layui-icon-loading");
					refreshBtn.addClass("layui-icon-refresh-1");
				}, 600)
			}

			/**
			 * @since Pear Admin 4.0.3
			 *
			 * 切换内容页面
			 *
			 * PS: tabPages 模式下，如果页面不存在则新增，反则仅做切换。
			 */
			this.changePage = function (data) {
				if (isMuiltTab(configurationCache) === "true" || isMuiltTab(configurationCache) === true) {
					pearAdmin.instances.tabPage.changePage({ id: data.id, title: data.title, url: data.url, type: data.type, close: true });
				} else {
					pearAdmin.instances.page.changePage({ href: data.url, type: data.type });
				}
			}

		};

		/**
		 * @since Pear Admin 4.0
		 *
		 * 菜单折叠
		 */
		function collapse() {
			pearAdmin.instances.menu.collapse();
			var admin = $(".pear-admin");
			var left = $(".layui-icon-spread-left")
			var right = $(".layui-icon-shrink-right")
			if (admin.is(".pear-mini")) {
				left.addClass("layui-icon-shrink-right")
				left.removeClass("layui-icon-spread-left")
				admin.removeClass("pear-mini");
				pearAdmin.instances.menu.isCollapse = false;
			} else {
				right.addClass("layui-icon-spread-left")
				right.removeClass("layui-icon-shrink-right")
				admin.addClass("pear-mini");
				pearAdmin.instances.menu.isCollapse = true;
			}
		}

		/**
		 * @since Pear Admin 4.0
		 *
		 * 使用 admin.logout(Function) 实现注销
		 *
		 * Promise<boolean> 作为返回值类型时，泛型内容为 true 时视为注销成功，则清除 pearAdmin.instances.tabPage 缓存
		 *
		 * 否则视为注销失败，不做任何处置。
		 */
		function clearTabCache() {
			if (pearAdmin.instances.tabPage != undefined) {
				pearAdmin.instances.tabPage.clear();
			}
		}

		body.on("click", ".logout", function () {
			var result = logout();
			// 兼容旧版 boolean 返回值与新版 Promise 返回值
			if (result && typeof result.then === "function") {
				result.then(function (asyncResult) {
					if (asyncResult) clearTabCache();
				}).catch(function (error) {
					console.warn('[hui.admin] 注销回调失败:', error);
				});
			} else if (result !== false) {
				clearTabCache();
			}
		})

		body.on("click", ".collapse,.pear-cover", function () {
			collapse();
		});

		body.on("click", ".fullScreen", function () {
			if ($(this).hasClass("layui-icon-screen-restore")) {
				fullscreen.fullClose();
			} else {
				fullscreen.fullScreen();
			}
		});

		// 用户可能按 Esc 退出全屏，监听浏览器事件统一同步图标与提示文案
		function syncFullscreenState() {
			var full = !!fullscreen.isFullscreen();
			var key = full ? "header.exitFullscreen" : "header.fullscreen";
			$(".fullScreen").eq(0)
				.toggleClass("layui-icon-screen-restore", full)
				.attr({
					"data-i18n-title": key,
					"data-i18n-aria": key,
					"title": lang.t(key),
					"aria-label": lang.t(key)
				});
		}
		$(document).off("fullscreenchange.huiFs webkitfullscreenchange.huiFs").on(
			"fullscreenchange.huiFs webkitfullscreenchange.huiFs",
			syncFullscreenState
		);

		body.on("click", '[data-hui-home]', function (event) {
			event.preventDefault();
			var index = configurationCache && configurationCache.tab && configurationCache.tab.index;
			if (!index) return;
			pearAdmin.changePage({
				id: index.id,
				title: index.title,
				titleEn: index.titleEn,
				url: index.href,
				type: "_component"
			});
		});

		body.on("click", '[user-menu-id]', function () {
			if (isMuiltTab(configurationCache) === "true" || isMuiltTab(configurationCache) === true) {
				pearAdmin.instances.tabPage.changePage({
					id: $(this).attr("user-menu-id"),
					title: $(this).attr("user-menu-title") || $(this).text(),
					url: $(this).attr("user-menu-url"),
					close: true
				}, 300);
			} else {
				pearAdmin.instances.page.changePage({
					href: $(this).attr("user-menu-url"),
					type: "_component"
				}, true);
			}
		});

		body.on("click", ".setting", function () {
			if (settingLayerIndex != null) {
				layer.close(settingLayerIndex);
				settingLayerIndex = null;
				return;
			}

			var menuItem =
				'<li class="layui-this" data-select-bgcolor="dark-theme" >' +
				'<a href="javascript:;" data-skin="skin-blue" style="" class="clearfix full-opacity-hover" data-i18n-title="setting.menuDark" data-i18n-aria="setting.menuDark" title="' + lang.t('setting.menuDark') + '" aria-label="' + lang.t('setting.menuDark') + '">' +
				'<div><span style="display:block; width: 20%; float: left; height: 12px; background: #28333E;"></span><span style="display:block; width: 80%; float: left; height: 12px; background: white;"></span></div>' +
				'<div><span style="display:block; width: 20%; float: left; height: 40px; background: #28333E;"></span><span style="display:block; width: 80%; float: left; height: 40px; background: #f4f5f7;"></span></div>' +
				'</a>' +
				'</li>';

			menuItem +=
				'<li  data-select-bgcolor="light-theme" >' +
				'<a href="javascript:;" data-skin="skin-blue" style="" class="clearfix full-opacity-hover" data-i18n-title="setting.menuLight" data-i18n-aria="setting.menuLight" title="' + lang.t('setting.menuLight') + '" aria-label="' + lang.t('setting.menuLight') + '">' +
				'<div><span style="display:block; width: 20%; float: left; height: 12px; background: white;"></span><span style="display:block; width: 80%; float: left; height: 12px; background: white;"></span></div>' +
				'<div><span style="display:block; width: 20%; float: left; height: 40px; background: white;"></span><span style="display:block; width: 80%; float: left; height: 40px; background: #f4f5f7;"></span></div>' +
				'</a>' +
				'</li>';

			var menuHtml =
				'<div class="pearone-color">\n' +
				'<div class="color-title" data-i18n="setting.menuStyle">' + lang.t('setting.menuStyle') + '</div>\n' +
				'<div class="color-content">\n' +
				'<ul>\n' + menuItem + '</ul>\n' +
				'</div>\n' +
				'</div>';

			var headItem =
				'<li class="layui-this" data-select-header="light-theme" >' +
				'<a href="javascript:;" data-skin="skin-blue" style="" class="clearfix full-opacity-hover" data-i18n-title="setting.menuLight" data-i18n-aria="setting.menuLight" title="' + lang.t('setting.menuLight') + '" aria-label="' + lang.t('setting.menuLight') + '">' +
				'<div><span style="display:block; width: 20%; float: left; height: 12px; background: #28333E;"></span><span style="display:block; width: 80%; float: left; height: 12px; background: white;"></span></div>' +
				'<div><span style="display:block; width: 20%; float: left; height: 40px; background: #28333E;"></span><span style="display:block; width: 80%; float: left; height: 40px; background: #f4f5f7;"></span></div>' +
				'</a>' +
				'</li>';

			headItem +=
				'<li  data-select-header="dark-theme" >' +
				'<a href="javascript:;" data-skin="skin-blue" style="" class="clearfix full-opacity-hover" data-i18n-title="setting.menuDark" data-i18n-aria="setting.menuDark" title="' + lang.t('setting.menuDark') + '" aria-label="' + lang.t('setting.menuDark') + '">' +
				'<div><span style="display:block; width: 20%; float: left; height: 12px; background: #28333E;"></span><span style="display:block; width: 80%; float: left; height: 12px; background: #28333E;"></span></div>' +
				'<div><span style="display:block; width: 20%; float: left; height: 40px; background: #28333E;"></span><span style="display:block; width: 80%; float: left; height: 40px; background: #f4f5f7;"></span></div>' +
				'</a>' +
				'</li>';

			headItem +=
				'<li  data-select-header="auto-theme" >' +
				'<a href="javascript:;" data-skin="skin-blue" style="" class="clearfix full-opacity-hover" data-i18n-title="setting.auto" data-i18n-aria="setting.auto" title="' + lang.t('setting.auto') + '" aria-label="' + lang.t('setting.auto') + '">' +
				'<div><span style="display:block; width: 20%; float: left; height: 12px; background: #28333E;"></span><span style="display:block; width: 80%; float: left; height: 12px; background: var(--global-primary-color);" ></span></div>' +
				'<div><span style="display:block; width: 20%; float: left; height: 40px; background: #28333E;"></span><span style="display:block; width: 80%; float: left; height: 40px; background: #f4f5f7;"></span></div>' +
				'</a>' +
				'</li>';

			var headHtml =
				'<div class="pearone-color">\n' +
				'<div class="color-title" data-i18n="setting.headerStyle">' + lang.t('setting.headerStyle') + '</div>\n' +
				'<div class="color-content">\n' +
				'<ul>\n' + headItem + '</ul>\n' +
				'</div>\n' +
				'</div>';

			var moreItem =
				'<div class="layui-form-item hui-setting-row"><span class="set-text" data-i18n="setting.menuSplit">' + lang.t('setting.menuSplit') + '</span><div class="layui-input-inline"><input type="checkbox" name="control" lay-filter="control" lay-skin="switch"></div></div>';

			moreItem +=
				'<div class="layui-form-item hui-setting-row"><span class="set-text" data-i18n="setting.multiTab">' + lang.t('setting.multiTab') + '</span><div class="layui-input-inline"><input type="checkbox" name="muilt-tab" lay-filter="muilt-tab" lay-skin="switch"></div></div>';

			moreItem +=
				'<div class="layui-form-item hui-setting-row"><span class="set-text" data-i18n="setting.banner">' + lang.t('setting.banner') + '</span><div class="layui-input-inline"><input type="checkbox" name="banner" lay-filter="banner" lay-skin="switch"></div></div>';

			moreItem +=
				'<div class="layui-form-item hui-setting-row"><span class="set-text" data-i18n="setting.footer">' + lang.t('setting.footer') + '</span><div class="layui-input-inline"><input type="checkbox" name="footer" lay-filter="footer" lay-skin="switch"></div></div>';

			moreItem +=
				'<div class="layui-form-item hui-setting-row"><span class="set-text" data-i18n="setting.darkMode">' + lang.t('setting.darkMode') + '</span><div class="layui-input-inline"><input type="checkbox" name="dark" lay-filter="dark" lay-skin="switch"></div></div>';

			var moreHtml = '<br><div class="pearone-color">\n' +
				'<div class="color-title" data-i18n="setting.moreSettings">' + lang.t('setting.moreSettings') + '</div>\n' +
				'<div class="color-content">\n' +
				'<form class="layui-form">\n' + moreItem + '</form>\n' +
				'</div>\n' +
				'</div>';

			layer.open({
				type: 1,
				offset: 'r',
				area: ['320px', '100%'],
				title: false,
				shade: 0.15,
				closeBtn: 0,
				shadeClose: true,
				anim: -1,
				skin: 'layer-anim-right',
				move: false,
				content: menuHtml + headHtml + buildColorHtml() + moreHtml,
				end: function () {
					settingLayerIndex = null;
				},
				success: function (layero, index) {
					settingLayerIndex = index;
					form.render();

					var color = localStorage.getItem("theme-color");
					var menu = localStorage.getItem("theme-menu");
					var header = localStorage.getItem("theme-header");

					if (color !== "null") {
						$(".select-color-item").removeClass("layui-icon").removeClass("layui-icon-ok");
						$("*[color-id='" + color + "']").addClass("layui-icon").addClass("layui-icon-ok");
					}

					if (menu !== "null") {
						$("*[data-select-bgcolor]").removeClass("layui-this");
						$("[data-select-bgcolor='" + menu + "']").addClass("layui-this");
					}

					if (header !== "null") {
						$("*[data-select-header]").removeClass("layui-this");
						$("[data-select-header='" + header + "']").addClass("layui-this");
					}

					$('#layui-layer-shade' + index).click(function () {
						var $layero = $('#layui-layer' + index);
						$layero.animate({
							left: $layero.offset().left + $layero.width()
						}, 200, function () {
							layer.close(index);
						});
					})

					// layer 每次打开都会重建表单，事件只注册一次，避免重复触发
					if (!settingEventsBound) {
						settingEventsBound = true;

						form.on('switch(control)', function () {
							localStorage.setItem("control", this.checked);
							window.location.reload();
						})

						form.on('switch(muilt-tab)', function () {
							localStorage.setItem("muilt-tab", this.checked);
							window.location.reload();
						})

						form.on('switch(banner)', function () {
							localStorage.setItem("theme-banner", this.checked);
							pearAdmin.bannerSkin(this.checked);
						})

						form.on('switch(footer)', function () {
							localStorage.setItem("footer", this.checked);
							pearAdmin.footer(this.checked);
						})

						form.on('switch(dark)', function () {
							localStorage.setItem("dark", this.checked);
							pearAdmin.switchTheme(this.checked);
						})
					}

					if (localStorage.getItem('theme-banner') === 'true') {
						$('input[name="banner"]').attr('checked', 'checked')
					} else {
						$('input[name="banner"]').removeAttr('checked')
					}

					if (localStorage.getItem('control') === 'true') {
						$('input[name="control"]').attr('checked', 'checked')
					} else {
						$('input[name="control"]').removeAttr('checked')
					}

					if (localStorage.getItem('muilt-tab') === 'true') {
						$('input[name="muilt-tab"]').attr('checked', 'checked')
					} else {
						$('input[name="muilt-tab"]').removeAttr('checked')
					}

					if (localStorage.getItem('footer') === 'true') {
						$('input[name="footer"]').attr('checked', 'checked')
					} else {
						$('input[name="footer"]').removeAttr('checked')
					}

					if (localStorage.getItem('dark') === 'true') {
						$('input[name="dark"]').attr('checked', 'checked')
					} else {
						$('input[name="dark"]').removeAttr('checked')
					}

					form.render('checkbox');
				}
			});
		});

		body.on('click', '[data-select-bgcolor]', function () {
			var theme = $(this).attr('data-select-bgcolor');
			$('[data-select-bgcolor]').removeClass("layui-this");
			$(this).addClass("layui-this");
			localStorage.setItem("theme-menu", theme);
			pearAdmin.menuSkin(theme);
		});

		body.on('click', '[data-select-header]', function () {
			var headerColor = $(this).attr('data-select-header');
			$('[data-select-header]').removeClass("layui-this");
			$(this).addClass("layui-this");
			localStorage.setItem("theme-header", headerColor);
			if (headerColor == "auto-theme") {
				localStorage.setItem("auto-head", true);
				pearAdmin.changeTheme();
			} else {
				localStorage.setItem("auto-head", false);
				pearAdmin.changeTheme();
			}
			pearAdmin.headerSkin(headerColor);
		});

		body.on('click', '.select-color-item', function () {
			$(".select-color-item").removeClass("layui-icon").removeClass("layui-icon-ok");
			$(this).addClass("layui-icon").addClass("layui-icon-ok");
			var colorId = $(".select-color-item.layui-icon-ok").attr("color-id");
			var currentColor = getColorById(colorId);
			localStorage.setItem("theme-color", currentColor.id);
			localStorage.setItem("theme-color-color", currentColor.color);
			localStorage.setItem("theme-color-second", currentColor.second);
			pearAdmin.changeTheme();
		});

		function getColorById(id) {
			var color;
			var flag = false;
			$.each(configurationCache.colors || [], function (i, value) {
				if (value.id === id) {
					color = value;
					flag = true;
				}
			})
			if (flag === false || configurationCache.theme.allowCustom === false) {
				$.each(configurationCache.colors || [], function (i, value) {
					if (value.id === configurationCache.theme.defaultColor) {
						color = value;
					}
				})
			}
			return color || { id: 'default', color: '#16baaa', second: '#ecf5ff' };
		}

		function buildColorHtml() {
			var colors = "";
			$.each(configurationCache.colors, function (i, value) {
				colors += "<span class='select-color-item' color-id='" + value.id + "' style='background-color:" + value.color +
					";'></span>";
			})
			return "<div class='select-color'><div class='select-color-title' data-i18n='setting.themeColor'>" + lang.t('setting.themeColor') + "</div><div class='select-color-content'>" +
				colors + "</div></div>"
		}

		function compatible() {
			if ($(window).width() <= 768) {
				collapse()
			}
		}

		function isControl(option) {
			if (option.theme.allowCustom) {
				if (localStorage.getItem("control") != null) {
					return localStorage.getItem("control")
				} else {
					return option.menu.control
				}
			} else {
				return option.menu.control
			}
		}

		function isMuiltTab(option) {
			if (option.theme.allowCustom) {
				if (localStorage.getItem("muilt-tab") != null) {
					return localStorage.getItem("muilt-tab")
				} else {
					return option.tab.enable
				}
			} else {
				return option.tab.enable
			}
		}

		window.addEventListener('resize', function () {
			if (!fullscreen.isFullscreen()) {
				$(".fullScreen").eq(0).removeClass("layui-icon-screen-restore");
			}
		});

		$(window).on('resize', tools.debounce(function () {
			if (pearAdmin.instances.menu && !pearAdmin.instances.menu.isCollapse && $(window).width() <= 768) {
				collapse();
			}
		}, 50));

		exports('admin', pearAdmin);
	})
