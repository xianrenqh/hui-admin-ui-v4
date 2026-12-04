layui.define(['jquery', 'element', 'lang'], function (exports) {
	"use strict";

	var $ = layui.jquery;
	var element = layui.element;
	var lang = layui.lang;

	/**
	 * 修复记录（相对 Pear Admin 4.0.3 原版 page.js）：
	 * 1. 去掉同步 Ajax（async:false），改为 Promise 异步 + loading 遮罩，避免卡 UI
	 * 2. 新增页面生命周期：register / destroy（按 tabId 登记，供 tabPage 关闭时回收）
	 * 3. 新增 uid() / $()：解决 keepState 多标签下 DOM id / lay-filter 冲突
	 * 4. loadHtml / injectHtml 供 tabPage 复用，行为与单页一致
	 */
	function pageErrorNode(text) {
		return $('<div class="pear-page-error"></div>').text(text);
	}

	/** 页面加载失败提示 */
	function loadFailedText(xhr) {
		return lang.t('tab.loadFailed', {
			status: (xhr && xhr.status) || '',
			statusText: (xhr && xhr.statusText) || ''
		});
	}

	var page = function (opt) {
		this.option = opt || {};
		this._registry = {};
		this._activeId = '_single';
	};

	function normalizeId(id) {
		return String(id == null || id === '' ? '_single' : id);
	}

	/**
	 * @since Pear Admin 4.0
	 *
	 * 创建 Page 页面
	 */
	page.prototype.render = function (opt) {
		var option = {
			elem: opt.elem,
			url: opt.url,
			width: opt.width || "100%",
			height: opt.height || "100%",
			title: opt.title,
			scopeId: opt.scopeId === true || opt.scopeId === "true"
		}
		this.option = option;
		this._activeId = '_single';
		renderContent(option);
		this.changePage({ href: option.url, type: "_component" });
		return this;
	}

	/**
	 * 设置当前激活 tabId（tabPage 切换时调用）
	 */
	page.prototype.setActive = function (id) {
		this._activeId = normalizeId(id);
	}

	page.prototype.getActive = function () {
		return this._activeId || '_single';
	}

	/**
	 * 当前正在注入/激活的 page id。
	 * 业务页应在脚本顶部同步取值并在异步回调里复用：
	 *   var pageId = layui.page.current();
	 *   layui.page.register({ destroy: fn }, pageId);
	 */
	page.prototype.current = function () {
		return normalizeId(this._activeId);
	}

	/**
	 * 获取某个标签页的源地址（绝对 URL），用于解析页面内相对路径
	 */
	page.prototype.base = function (tabId) {
		var id = normalizeId(tabId || this._activeId);
		var $panel = $("[data-frameid='" + id + "']").first();
		var base = $panel.attr('data-base');
		if (base) {
			try { return new URL(base, location.href).href; } catch (e) { return base; }
		}
		var fallback = $('#content .pear-page-content').attr('data-base') ||
			$('#content .pear-page-content').attr('href') ||
			(this.option && this.option.href);
		if (fallback) {
			try { return new URL(fallback, location.href).href; } catch (e) { return fallback; }
		}
		return location.href;
	}

	/**
	 * 把页面内的相对地址解析为绝对地址。
	 * 业务页里 JS 动态拼的地址（Ajax/弹窗/iframe）不会经过注入时的属性重写，
	 * 需要用 layui.page.resolve('xxx.json') 才能兼容子路径部署。
	 */
	page.prototype.resolve = function (url, tabId) {
		if (!url) return url;
		if (/^(?:https?:)?\/\/|^data:|^blob:|^mailto:|^javascript:|^tel:|^#/i.test(url)) return url;
		try {
			return new URL(url, this.base(tabId)).href;
		} catch (e) {
			return url;
		}
	}

	/**
	 * 生成带标签作用域的 DOM id，避免多标签同页 id 冲突。
	 * 业务页写法：table.render({ elem: '#' + layui.page.uid('userTable') })
	 */
	page.prototype.uid = function (name, tabId) {
		var id = normalizeId(tabId || this._activeId);
		var safe = String(name || '').replace(/[^a-zA-Z0-9_-]/g, '-');
		return 'pear-' + id + '-' + safe;
	}

	/**
	 * 在当前页面容器内查询；'#name'（含 '#name .child' 这类组合选择器）自动映射 uid 后的实际 id。
	 */
	page.prototype.$ = function (selector, tabId) {
		var $root = this.panel(tabId);
		if (!$root.length) return $(selector);
		if (typeof selector === 'string') {
			var match = /^#([\w:-]+)((?:\s+[^\s].*)?)$/.exec(selector);
			if (match) {
				var $hit = $root.find('#' + this.uid(match[1], tabId) + (match[2] || ''));
				if ($hit.length) return $hit;
				return $root.find(selector);
			}
		}
		return $root.find(selector);
	}

	/**
	 * 当前页面内容根节点
	 */
	page.prototype.panel = function (tabId) {
		var id = normalizeId(tabId || this._activeId);
		var $byScope = $(`[data-frameid='${id}']`);
		if ($byScope.length) return $byScope;
		return $('#content .pear-page-content').first();
	}

	/**
	 * @since 4.0.4 生命周期登记
	 *
	 * 业务页在脚本末尾调用：
	 *   layui.page.register({ init: fn, destroy: fn });
	 * 关闭标签 / 刷新时，壳会调用 destroy 回收资源。
	 */
	page.prototype.register = function (pageObj, id) {
		var key = normalizeId(id || this._activeId);
		this._registry[key] = pageObj || null;
	}

	page.prototype.destroy = function (id) {
		var key = normalizeId(id || this._activeId);
		var cur = this._registry[key];
		if (cur && typeof cur.destroy === 'function') {
			try { cur.destroy(); } catch (e) { console.warn('[pear.page] destroy error:', e); }
		}
		delete this._registry[key];
	}

	/**
	 * 销毁除指定标签外的所有页面生命周期（keepState:false 时切页使用）
	 */
	page.prototype.destroyAllExcept = function (id) {
		var self = this;
		var keep = normalizeId(id);
		Object.keys(this._registry).forEach(function (key) {
			if (key !== keep) self.destroy(key);
		});
	}

	/**
	 * 标签页处于非激活态时容器为 display:none，图表 / 裁剪 / 预览类控件按 0 尺寸初始化会错乱。
	 * 用本方法把初始化推迟到容器真正有尺寸之后，返回的函数用于在页面 destroy 时取消待执行的观察器。
	 */
	page.prototype.onVisible = function (elem, callback) {
		var el = elem && elem.jquery ? elem[0] : elem;
		if (!el) return function () { };
		var done = false;
		var observer = null;
		var $panel = null;

		function run() {
			if (done) return;
			done = true;
			if (observer) observer.disconnect();
			if ($panel) $panel.off("hui:panelshow");
			try { callback(el); } catch (e) { console.warn('[hui.page] onVisible error:', e); }
		}

		function hasSize() {
			return el.offsetWidth > 0 && el.offsetHeight > 0;
		}

		if (hasSize()) {
			run();
			return function () { };
		}

		// 标签页切换时面板由 display:none 变为可见，浏览器不一定产生 ResizeObserver 回调，
		// 因此同时监听框架在 tab 切换处派发的事件，保证初始化时机确定。
		$panel = $(el).closest(".layui-tab-item, .pear-page-content");
		$panel.on("hui:panelshow", function () {
			if (hasSize()) run();
		});
		if (typeof ResizeObserver !== 'undefined') {
			observer = new ResizeObserver(function () {
				if (hasSize()) run();
			});
			observer.observe(el);
		} else {
			setTimeout(run, 300);
		}
		return function () {
			done = true;
			if (observer) observer.disconnect();
			if ($panel) $panel.off("hui:panelshow");
		};
	}

	/**
	 * @since Pear Admin 4.0
	 *
	 * 切换 Page 页面
	 */
	page.prototype.changePage = function (options) {
		var $frame = $(`#${this.option.elem} .pear-page-content`);
		if (!$frame.length) return;

		this.destroy('_single');
		this._activeId = '_single';

		if (options.type === "_iframe") {
			if (/^\s*(?:javascript|vbscript):/i.test(String(options.href || ''))) {
				$frame.empty().append(pageErrorNode(lang.t('tab.unsupportedUrl')));
			} else {
				$frame.empty().append($("<iframe>", {
					src: options.href,
					scrolling: "auto",
					frameborder: "0",
					allowfullscreen: "true"
				}));
			}
		} else {
			this._load(options.href, $frame);
		}
		// 记录页面自身地址，供 layui.page.resolve() 解析相对路径（兼容子路径部署）
		try {
			$frame.attr('data-base', new URL(String(options.href || ''), location.href).href);
		} catch (e) { /* 非法地址则回退到壳文档地址 */ }
		$frame.attr("data-src", options.href);
		$frame.attr("type", options.type);
		$frame.attr("href", options.href);
	}

	/**
	 * 拉取 HTML（Promise）
	 */
	page.prototype.loadHtml = function (href) {
		return new Promise(function (resolve, reject) {
			$.ajax({
				url: href,
				type: 'get',
				dataType: 'html',
				cache: false,
				success: resolve,
				error: reject
			});
		});
	}

	/**
	 * 注入 HTML 到容器：DOM + 内联/外链脚本（异步，返回 Promise）
	 * - 外链脚本按文档顺序执行，内联脚本默认包 IIFE（可用 data-global 关闭）
	 * - 未开启 scopeId 时会检测并提示重复 DOM id
	 * @param href 页面自身 URL（可选）。注入模式下片段会被搬进壳文档，
	 *             相对路径必须按页面自身 URL 预先解析成绝对 URL，
	 *             否则部署在子路径（如 GitHub Pages /hui-admin-ui-v4/）时
	 *             `../../xxx` 会被解析到域名根目录导致 404。
	 */
	page.prototype.injectHtml = function (html, container, href) {
		var self = this;
		var $frame = container.jquery ? container : $(container);
		var frameId = $frame.attr('data-frameid');
		var baseUrl = href || $frame.attr('href') || $frame.attr('data-src') || '';
		// baseUrl 可能是页面相对路径（如 view/analysis/index.html），必须先转绝对 URL
		if (baseUrl) {
			try { baseUrl = new URL(baseUrl, location.href).href; } catch (e) { baseUrl = ''; }
		}
		if (baseUrl) {
			$frame.attr('data-base', baseUrl);
		}

		var parsed = this._parseFragment(html, baseUrl);
		var prevActive = this._activeId;
		if (frameId) this._activeId = normalizeId(frameId);
		try {
			this._scopeDom(parsed.nodes);
			$frame.empty().append(parsed.nodes);
			// 业务页中带 data-i18n 的节点按当前语言渲染
			lang.apply($frame);
			this._warnDuplicateIds($frame, baseUrl);
		} finally {
			this._activeId = prevActive;
		}

		// 外链脚本先并行预取（同源），再严格按文档顺序执行；
		// 内联脚本默认包一层 IIFE，避免不同标签页的 var / function 互相污染。
		var fetched = parsed.scripts.map(function (item) {
			if (!item.src || item.module) return null;
			var src = self._resolveUrl(item.src, baseUrl);
			return self._fetchScript(src).then(function (text) {
				return { text: text, src: src };
			}, function (error) {
				return { error: error, src: src };
			});
		});

		var chain = Promise.resolve();
		parsed.scripts.forEach(function (item, index) {
			chain = chain.then(function () {
				if (!$frame.closest('body').length) return;
				if (item.module) {
					if (item.src) {
						return self._loadExternalScript(self._resolveUrl(item.src, baseUrl), true);
					}
					self._runPageCode(item.code, frameId, true);
					return;
				}
				if (item.src) {
					return fetched[index].then(function (result) {
						if (result.error) {
							// 跨域脚本无法 fetch 时退回动态 script 标签
							return self._loadExternalScript(result.src, false);
						}
						// 外链库保持原始全局行为，不做 IIFE 包裹
						self._runPageCode(result.text, frameId, true);
					});
				}
				self._runPageCode(item.code, frameId, item.global);
			});
		});

		return chain.catch(function (error) {
			console.error('[hui.page] 页面脚本执行失败:', baseUrl, error);
			throw error;
		});
	}

	/**
	 * @private 执行页面脚本，并在执行期间切换到当前标签作用域
	 */
	page.prototype._runPageCode = function (code, frameId, raw) {
		if (!code) return;
		var prevActive = this._activeId;
		if (frameId) this._activeId = normalizeId(frameId);
		try {
			(0, eval)(raw ? code : '(function(){\n' + code + '\n}).call(window);');
		} finally {
			this._activeId = prevActive;
		}
	}

	/**
	 * @private 同源脚本预取
	 */
	page.prototype._fetchScript = function (src) {
		return new Promise(function (resolve, reject) {
			$.ajax({ url: src, type: 'GET', dataType: 'text', cache: true })
				.done(function (text) {
					resolve(String(text || '').replace(/^\uFEFF/, ''));
				}).fail(reject);
		});
	}

	/**
	 * @private 跨域 / module 脚本回退加载
	 */
	page.prototype._loadExternalScript = function (src, isModule) {
		return new Promise(function (resolve, reject) {
			var s = document.createElement('script');
			s.src = src;
			if (isModule) s.type = 'module';
			s.onload = function () { resolve(); };
			s.onerror = function () { reject(new Error('脚本加载失败：' + src)); };
			document.body.appendChild(s);
		});
	}

	/**
	 * @private 未开启 scopeId 时提示重复 DOM id
	 */
	page.prototype._warnDuplicateIds = function ($frame, baseUrl) {
		if (this.option.scopeId) return;
		var root = $frame[0];
		var conflicts = [];
		$frame.find('[id]').each(function () {
			var id = this.id;
			if (!id) return;
			var found = document.getElementById(id);
			if (found && found !== this && root && !root.contains(found)) {
				conflicts.push(id);
			}
		});
		if (conflicts.length) {
			console.warn('[hui.page] 页面 ' + baseUrl + ' 存在重复 DOM id：' +
				conflicts.slice(0, 5).join(', ') +
				(conflicts.length > 5 ? ' ...' : '') +
				'。多标签打开同一页面时可能互相覆盖，可开启 tab.scopeId 并配合 layui.page.$()。');
		}
	}


	page.prototype.refresh = function (loading) {
		var self = this;
		var $frameLoad = $(`#${this.option.elem} .pear-page-loading`);
		var $frame = $(`#${this.option.elem} .pear-page-content`);
		if (loading) {
			$frameLoad.css({ display: 'block' });
		}
		if ($frame.attr("type") === "_iframe") {
			$frame.empty().append($("<iframe>", {
				src: $frame.attr("href"),
				scrolling: "auto",
				frameborder: "0",
				allowfullscreen: "true"
			}));
			const $contentFrame = $frame.find("iframe");
			$contentFrame.on("load", () => {
				$frameLoad.fadeOut(300);
			})
		} else {
			var href = $frame.attr("href");
			this.destroy('_single');
			this._load(href, $frame).then(function () {
				$frameLoad.fadeOut(300);
			});
		}
	}

	/**
	 * @private 拉取并注入（含错误提示）
	 */
	page.prototype._load = function (href, $frame) {
		var self = this;
		if (!href) return Promise.resolve();
		return this.loadHtml(href).then(function (html) {
			return self.injectHtml(html, $frame, href);
		}).then(function () {
			element.init();
		}).catch(function (xhr) {
			if (xhr instanceof Error) {
				// 注入阶段抛异常（非 ajax 失败），输出真实错误便于排查
				console.error('[pear.page] 页面注入失败:', xhr);
			}
			$frame.empty().append(pageErrorNode(loadFailedText(xhr)));
		});
	}

	/**
	 * @private 将相对 URL 解析为绝对 URL（以 baseUrl 为基准）；
	 *          协议相对 / data: / blob: / 锚点等保持原样。
	 */
	page.prototype._resolveUrl = function (url, baseUrl) {
		if (!url) return url;
		if (/^(?:https?:)?\/\/|^data:|^blob:|^mailto:|^javascript:|^tel:|^#/i.test(url)) return url;
		try {
			if (baseUrl) baseUrl = new URL(baseUrl, location.href).href;
			return new URL(url, baseUrl || location.href).href;
		} catch (e) {
			return url;
		}
	}

	/**
	 * @private 分离 DOM 与 script
	 */
	page.prototype._parseFragment = function (html, baseUrl) {
		var template = document.createElement('template');
		// 与原版 $frame.html(data) 行为对齐：整页解析注入。
		// <head> 里的 <link>/<style> 会被片段解析解包进 content，注入后样式继续生效；
		// <title>/<meta> 注入面板内无害。若只截取 <body>，页面级样式会全部丢失。
		template.innerHTML = html;

		var scripts = [];
		// 仅提取可执行脚本；type="text/html" 等模板节点（laytpl 工具栏/单元格模板）
		// 必须保留在 DOM 中供 laytpl 按 id 读取，绝不能 eval（否则抛 Unexpected token '<'）
		var EXECUTABLE = ['', 'text/javascript', 'application/javascript', 'module'];
		// 注入模式下相对路径按页面自身 URL 预解析为绝对 URL（子路径部署兼容）
		if (baseUrl) {
			var SELF_CLOSING_URL = /^(?:https?:)?\/\/|^data:|^blob:|^mailto:|^javascript:|^tel:|^#/i;
			Array.prototype.forEach.call(
				template.content.querySelectorAll('[src], [href]'),
				function (el) {
					['src', 'href'].forEach(function (attr) {
						var val = el.getAttribute(attr);
						if (!val || SELF_CLOSING_URL.test(val)) return;
						try {
							el.setAttribute(attr, new URL(val, baseUrl).href);
						} catch (e) { /* 非法 URL 保持原样 */ }
					});
				});
		}
		var scriptNodes = template.content.querySelectorAll('script');
		Array.prototype.forEach.call(scriptNodes, function (node) {
			var type = (node.getAttribute('type') || '').trim().toLowerCase();
			if (EXECUTABLE.indexOf(type) === -1) return; // 模板节点留在片段里
			scripts.push({
				src: node.getAttribute('src') || '',
				code: node.textContent || '',
				async: node.hasAttribute('async'),
				module: type === 'module',
				// data-global 的内联脚本跳过 IIFE，用于确实需要挂全局变量的存量页面
				global: node.hasAttribute('data-global')
			});
			node.parentNode.removeChild(node);
		});
		return { nodes: template.content, scripts: scripts };
	}

	/**
	 * @private 给片段内 id / for / lay-filter 加当前页前缀（可选启用）
	 * 默认关闭以兼容存量页面；配置 tab.scopeId: true 后开启。
	 */
	page.prototype._scopeDom = function (root) {
		if (!this.option.scopeId) return;
		var prefix = this.uid('');
		var nodes = root.querySelectorAll('[id], [for], [lay-filter]');
		Array.prototype.forEach.call(nodes, function (el) {
			['id', 'for', 'lay-filter'].forEach(function (attr) {
				var val = el.getAttribute(attr);
				if (!val || val.indexOf('pear-') === 0) return;
				if (attr === 'id' && (val === 'side' || val === 'content')) return;
				el.setAttribute(attr, prefix + val);
				if (attr === 'id') el.setAttribute('data-raw-id', val);
			});
		});
	}

	function renderContent(option) {
		$("#" + option.elem).html(`
			<div class='pear-page'>
				<div class='pear-page-content' type='${option.type}' href='${option.url}'></div>
				<div class="pear-page-loading">
					<div class="ball-loader">
						<span></span>
						<span></span>
						<span></span>
						<span></span>
					</div>
				</div>
			</div>`);
	}

	exports('page', new page());
});