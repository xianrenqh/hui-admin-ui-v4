layui.define(['jquery', 'element', 'dropdown', 'layer', 'page', 'tools', 'lang'], function (exports) {
	"use strict";

	var MOD_NAME = 'tabPage',
		$ = layui.jquery,
		layer = layui.layer,
		dropdown = layui.dropdown,
		element = layui.element,
		page = layui.page,
		lang = layui.lang,
		escapeHtml = layui.tools.escapeHtml;

	/** 属性值中的双引号需要额外转义，避免拼出的标签被截断 */
	function escapeAttr(value) {
		return escapeHtml(value).replace(/"/g, '&quot;');
	}

	/** 英文环境下优先使用条目的 titleEn，缺失时回退到 title */
	function pickTitle(item) {
		var english = lang.get().indexOf('en') === 0;
		return english && item.titleEn ? item.titleEn : item.title;
	}

	/** 标签标题的中英文数据属性，供 refreshTitles() 在语言切换时改写文本 */
	function titleDataAttrs(item) {
		var attrs = ' data-title-zh="' + escapeAttr(item.title || '') + '"';
		if (item.titleEn) attrs += ' data-title-en="' + escapeAttr(item.titleEn) + '"';
		return attrs;
	}

	/** 页面加载失败提示 */
	function loadFailedText(xhr) {
		return lang.t('tab.loadFailed', {
			status: (xhr && xhr.status) || '',
			statusText: (xhr && xhr.statusText) || ''
		});
	}

	var tabPage = function (opt) {
		this.option = opt;
	};

	var tabData = new Array();
	var tabDataCurrent = 0;
	var contextTabDOM;
	var currentOption;

	function persistTabData() {
		if (!currentOption || !currentOption.session) return;
		try {
			sessionStorage.setItem(currentOption.elem + "-pear-tab-page-data", JSON.stringify(tabData));
			sessionStorage.setItem(currentOption.elem + "-pear-tab-page-data-current", tabDataCurrent);
		} catch (e) {
			console.warn('[pear.tabPage] 标签缓存写入失败:', e);
		}
	}

	tabPage.prototype.render = function (opt) {

		var option = {
			elem: opt.elem,
			data: opt.data,
			index: opt.index,
			tool: opt.tool || true,
			roll: opt.roll || true,
			success: opt.success ? opt.success : function (id) { },
			session: opt.session ? opt.session : false,
			preload: opt.preload ? opt.preload : false,
			height: opt.height || "100%",
			width: opt.width || "100%",
			closeEvent: opt.closeEvent,
			tabMax: opt.tabMax,
			scopeId: opt.scopeId === true || opt.scopeId === "true"
		}

		currentOption = option;

		if (option.session) {
			var cached = sessionStorage.getItem(option.elem + "-pear-tab-page-data");
			if (cached != null) {
				try {
					tabData = JSON.parse(cached) || [];
					option.data = JSON.parse(cached) || [];
					tabDataCurrent = sessionStorage.getItem(option.elem + "-pear-tab-page-data-current");
					tabData.forEach(function (item, index) {
						if (item.id == tabDataCurrent) {
							option.index = index;
						}
					})
				} catch (e) {
					console.warn('[pear.tabPage] 标签缓存解析失败，已忽略:', e);
					tabData = opt.data;
					option.data = opt.data;
				}
			} else {
				tabData = opt.data;
			}
		} else {
			tabData = opt.data;
		}

		var lastIndex;
		var tab = createTab(option);
		$("#" + option.elem).html(tab);
		$(".layui-tab[lay-filter='" + option.elem + "'] .layui-tab-prev").click(function () {
			rollPage("left", option);
		})
		$(".layui-tab[lay-filter='" + option.elem + "'] .layui-tab-next").click(function () {
			rollPage("right", option);
		})
		element.init();
		// 优化：滚动钮按需显示——仅当标签溢出时出现；滚动时维护到边禁用态
		$(".layui-tab[lay-filter='" + option.elem + "'] .layui-tab-title").on("scroll",
			function () { updateRollState(option); });
		$(window).on("resize." + option.elem, function () { updateRollState(option); });
		updateRollState(option);

		if (!tabDataCurrent) {
			var activeItem = option.data[option.index] || option.data[0];
			tabDataCurrent = activeItem ? activeItem.id : 0;
		}
		page.setActive(tabDataCurrent || '_single');

		// 修复：异步填充面板（激活页优先；preload=true 时并行预载其余）
		$.each(option.data, function (i, item) {
			if (item.type === "_iframe") return;
			var isActive = (option.index == i);
			if (isActive || option.preload) {
				fillPanel(option, item);
			}
		});

		$("#" + option.elem).width(opt.width);
		$("#" + option.elem).height(opt.height);
		$("#" + option.elem).css({
			position: "relative"
		});

		closeEvent(option);

		option.success(tabDataCurrent || null);

		var closeMenuData = [{
			title: lang.t('tab.closeCurrent'),
			id: 1
		}, {
			title: lang.t('tab.closeOther'),
			id: 2
		}, {
			title: lang.t('tab.closeAll'),
			id: 3
		}];

		var closeMenu = dropdown.render({
			elem: `#${option.elem} .layui-tab-control > .layui-icon-down`,
			trigger: 'hover',
			data: closeMenuData,
			click: function (obj) {

				const id = obj.id;

				if (id === 1) {
					var currentTab = $(".layui-tab[lay-filter='" + option.elem +
						"'] .layui-tab-title .layui-this");
					if (currentTab.find("span").is(".able-close")) {
						var currentId = currentTab.attr("lay-id");
						tabDelete(option.elem, currentId, option.closeEvent, option);
					} else {
						layer.msg(lang.t('tab.cannotClose'), {
							icon: 3,
							time: 1000
						})
					}
				} else if (id === 2) {
					var currentId = $(".layui-tab[lay-filter='" + option.elem +
						"'] .layui-tab-title .layui-this").attr("lay-id");
					var tabtitle = $(".layui-tab[lay-filter='" + option.elem + "'] .layui-tab-title li");
					$.each(tabtitle, function (i) {
						if ($(this).attr("lay-id") != currentId) {
							if ($(this).find("span").is(".able-close")) {
								tabDelete(option.elem, $(this).attr("lay-id"), option.closeEvent,
									option);
							}
						}
					})
				} else {
					var currentId = $(".layui-tab[lay-filter='" + option.elem +
						"'] .layui-tab-title .layui-this").attr("lay-id");
					var tabtitle = $(".layui-tab[lay-filter='" + option.elem + "'] .layui-tab-title li");
					$.each(tabtitle, function (i) {
						if ($(this).find("span").is(".able-close")) {
							tabDelete(option.elem, $(this).attr("lay-id"), option.closeEvent, option);
						}
					})
				}

			}
		})

		// 语言切换后刷新下拉词条；旧版 dropdown 无 reload 时，直接改数据也能让下次展开重新读取
		$(document).off('hui:langchange.' + option.elem).on('hui:langchange.' + option.elem, function () {
			closeMenuData[0].title = lang.t('tab.closeCurrent');
			closeMenuData[1].title = lang.t('tab.closeOther');
			closeMenuData[2].title = lang.t('tab.closeAll');
			if (closeMenu && typeof closeMenu.reload === 'function') {
				closeMenu.reload({ data: closeMenuData });
			}
		});

		$("body .layui-tab[lay-filter='" + option.elem + "'] .layui-tab-title").on("contextmenu", "li",
			function (e) {
				var top = e.clientY;
				var left = e.clientX;
				var menuWidth = 150;
				var menu = `<ul>
								<li class='item' id='${option.elem}closeThis'>${escapeHtml(lang.t('tab.closeCurrent'))}</li>
								<li class='item' id='${option.elem}closeOther'>${escapeHtml(lang.t('tab.closeOther'))}</li>
								<li class='item' id='${option.elem}closeAll'>${escapeHtml(lang.t('tab.closeAll'))}</li>
							</ul>`;

				contextTabDOM = $(this);
				var isOutsideBounds = (left + menuWidth) > $(window).width();
				if (isOutsideBounds) {
					left = $(window).width() - menuWidth;
				}

				layer.open({
					type: 1,
					title: false,
					shade: false,
					skin: 'pear-tab-page-menu',
					closeBtn: false,
					area: [menuWidth + 'px', '108px'],
					fixed: true,
					anim: false,
					isOutAnim: false,
					offset: [top, left],
					content: menu,
					success: function (layero, index) {
						layer.close(lastIndex);
						lastIndex = index;
						menuEvent(option, index);
						var timer;
						$(layero).on('mouseout', function () {
							timer = setTimeout(function () {
								layer.close(index);
							}, 30)
						});

						$(layero).on('mouseover', function () {
							clearTimeout(timer);
						});

						$(layero).on('contextmenu', function () {
							return false;
						})
					}
				});
				return false;
			})

		mousewheelAndTouchmoveHandler(option)
		return new tabPage(option);
	}

	tabPage.prototype.click = function (callback) {
		var option = this.option;
		var elem = this.option.elem;
		element.on('tab(' + this.option.elem + ')', function (data) {
			var id = $("#" + elem + " .layui-tab-title .layui-this").attr("lay-id");

			// 修复：懒加载——非 preload 模式下，首次切到未加载面板时才拉取
			var item = tabData.filter(function (t) { return String(t.id) == String(id); })[0];
			if (item && item.type !== "_iframe") {
				var $panel = $("#" + elem + " [id='" + item.id + "']");
				if ($panel.length && $panel.attr("data-loaded") !== "1") {
					fillPanel(option, item);
				}
			}

			// 修复：切换到已加载标签时同步 page 的活动标签 id，避免 getActive()/register() 拿到旧值
			page.setActive(id);

			// 通知面板由隐藏变为可见，供 page.onVisible 等延迟初始化逻辑复查尺寸
			$("#" + elem + " [id='" + id + "']").trigger("hui:panelshow");

			tabDataCurrent = id;
			persistTabData();
			callback(id);
		});
	}

	/**
	 * @since 4.0.16
	 *
	 * 语言切换后按 span[data-title-zh] / [data-title-en] 改写标签标题
	 * （两个标题在创建标签时由菜单数据一次性写入，切换只改文本不改数据）
	 */
	tabPage.prototype.refreshTitles = function () {
		var english = lang.get().indexOf('en') === 0;
		var elem = this.option.elem;
		$(".layui-tab[lay-filter='" + elem + "'] .layui-tab-title span.title").each(function () {
			var $span = $(this);
			var zh = $span.attr("data-title-zh") || $span.text();
			var en = $span.attr("data-title-en");
			var text = english && en ? en : zh;
			if ($span.text().trim() !== text) $span.text(text);
		});
		return this;
	}

	tabPage.prototype.positionTab = function () {
		var $tabTitle = $('.layui-tab[lay-filter=' + this.option.elem + ']  .layui-tab-title');
		var autoLeft = 0;
		$tabTitle.children("li").each(function () {
			if ($(this).hasClass('layui-this')) {
				return false;
			} else {
				autoLeft += $(this).outerWidth();
			}
		});
		$tabTitle.animate({
			scrollLeft: autoLeft - $tabTitle.width() / 3
		}, 200);
	}

	tabPage.prototype.clear = function () {
		sessionStorage.removeItem(this.option.elem + "-pear-tab-page-data");
		sessionStorage.removeItem(this.option.elem + "-pear-tab-page-data-current");
		tabData = [];
		tabDataCurrent = 0;
	}

	tabPage.prototype.changeTabTitleById = function (id, title) {
		var currentTab = $(".layui-tab[lay-filter='" + this.option.elem + "'] .layui-tab-title [lay-id='" + id + "'] .title");
		// 运行时改名视为新的基准标题，避免语言切换后又被 data-title-zh 覆盖回旧值
		currentTab.text(title).attr("data-title-zh", title).removeAttr("data-title-en");
	}

	/**
	 * @since Pear Admin 4.0
	 * 
	 * 删除指定选项卡
	 * 
	 * @param id 编号
	 */
	tabPage.prototype.removeTab = function (id) {
		var elem = this.option.elem;
		if (id != undefined) {
			var currentTab = $(".layui-tab[lay-filter='" + elem + "'] .layui-tab-title [lay-id='" + id + "']");
			if (currentTab.find("span").is(".able-close")) {
				tabDelete(elem, id, () => { });
			}
		} else {
			var tabtitle = $(".layui-tab[lay-filter='" + elem + "'] .layui-tab-title li");
			$.each(tabtitle, function () {
				if ($(this).find("span").is(".able-close")) {
					tabDelete(elem, $(this).attr("lay-id"), () => { });
				}
			})
		}
	}

	/**
	 * @since Pear Admin 4.0
	 * 
	 * 删除其他选项卡
	 */
	tabPage.prototype.removeOtherTab = function () {
		var elem = this.option.elem;
		var currentId = $(".layui-tab[lay-filter='" + elem + "'] .layui-tab-title .layui-this").attr("lay-id");
		var tabtitle = $(".layui-tab[lay-filter='" + elem + "'] .layui-tab-title li");
		$.each(tabtitle, function () {
			if ($(this).attr("lay-id") != currentId) {
				if ($(this).find("span").is(".able-close")) {
					tabDelete(elem, $(this).attr("lay-id"), () => { });
				}
			}
		})
	}

	/**
	 * @since Pear Admin 4.0
	 * 
	 * 删除选中选项卡
	 */
	tabPage.prototype.removeCurrentTab = function () {
		var currentTab = $(".layui-tab[lay-filter='" + this.option.elem + "'] .layui-tab-title .layui-this");
		if (currentTab.find("span").is(".able-close")) {
			var currentId = currentTab.attr("lay-id");
			tabDelete(this.option.elem, currentId, () => { });
		}
	}

	/**
	 * @since Pear Admin 4.0
	 * 
	 * 切换选项卡
	 * 
	 * @param opt 内容
	 */
	tabPage.prototype.changePage = function (opt) {
		var self = this;
		var isIframe = opt.type === "_iframe";
		var url = String(opt.url || '');
		if (isIframe && /^\s*(?:javascript|vbscript):/i.test(url)) {
			layer.msg(lang.t('tab.unsupportedUrl'), { icon: 2, time: 1000 });
			return false;
		}

		var safeTitle = escapeHtml(pickTitle(opt));
		var safeId = escapeHtml(opt.id);
		var safeUrl = escapeHtml(url);
		var safeType = escapeHtml(opt.type);
		var title = `<span class="pear-tab-page-active"></span>
					 <span class="${opt.close ? 'able-close' : 'disable-close'} title"${titleDataAttrs(opt)}>${safeTitle}</span>
					 <i class="layui-icon layui-unselect layui-tab-close" role="button" tabindex="0" data-i18n-title="tab.closeTab" data-i18n-aria="tab.closeTab" title="${escapeHtml(lang.t('tab.closeTab'))}" aria-label="${escapeHtml(lang.t('tab.closeTab'))}">ဆ</i>`;

		function addTab() {
			element.tabAdd(self.option.elem, {
				id: opt.id,
				title: title,
				content: isIframe
					? `<iframe id="${safeId}" type="${safeType}" data-frameid="${safeId}" scrolling="auto" frameborder="0" src="${safeUrl}" style="width:100%;height:100%;" allowfullscreen="true"></iframe>`
					: `<div id="${safeId}" type="${safeType}" data-frameid="${safeId}" data-src="${safeUrl}" data-loaded="0"></div>`
			});
			if (!isIframe) {
				// 异步加载，不再 async:false 卡 UI
				fillPanel(self.option, { id: opt.id, url: url, type: opt.type });
			}
			tabData.push(opt);
			tabDataCurrent = opt.id;
			persistTabData();
		}

		var isData = false;
		$.each($(".layui-tab[lay-filter='" + this.option.elem + "'] .layui-tab-title li[lay-id]"),
			function () {
				if ($(this).attr("lay-id") == opt.id) {
					isData = true;
				}
			})

		if (isData == false) {
			if (this.option.tabMax != false &&
				$(".layui-tab[lay-filter='" + this.option.elem + "'] .layui-tab-title li[lay-id]").length >= this.option.tabMax) {
				layer.msg(lang.t('tab.maxLimit', { n: this.option.tabMax }), {
					icon: 2,
					time: 1000,
					shift: 6
				});
				return false;
			}
			addTab();
		}
		element.tabChange(this.option.elem, opt.id);
		tabDataCurrent = opt.id;
		persistTabData();
		// 新开标签可能触发溢出，刷新滚动钮显隐/禁用态
		updateRollState(this.option);
	}

	/**
	 * 刷新当前选型卡
	 * 
	 * @param time 动画时长
	 */
	tabPage.prototype.refresh = function (time) {

		var $iframe = $(".layui-tab[lay-filter='" + this.option.elem + "'] .layui-tab-content .layui-show > *");
		var $iframeLoad;

		if (time != false && time != 0) {
			$iframeLoad = $("#" + this.option.elem).find(".pear-tab-page-loading");
			$iframeLoad.css({
				display: "block"
			});
		}

		if ($iframe.attr("type") === "_iframe") {
			$iframe.attr("src", $iframe.attr("src"));
			$iframe.on("load", function () {
				$iframeLoad.fadeOut(300, function () {
					$iframeLoad.css({
						display: "none"
					});
				});
			})
		} else {
			// 修复：刷新走 page 模块生命周期（destroy 后重载），并复用 loading 遮罩
			var $panel = $iframe;
			var pid = String($panel.attr("id") || '');
			page.destroy(pid);
			$panel.attr("data-loaded", "0").empty();
			page.setActive(pid);
			var src = $panel.attr("data-src");
			page.loadHtml(src).then(function (html) {
				if (!$panel.closest('body').length) return;
				return page.injectHtml(html, $panel, src).then(function () {
					if (!$panel.closest('body').length) return;
					$panel.attr("data-loaded", "1");
					element.init();
					if ($iframeLoad != undefined) {
						$iframeLoad.fadeOut(300, function () {
							$iframeLoad.css({ display: "none" });
						});
					}
				});
			}).catch(function (xhr) {
				if ($iframeLoad != undefined) $iframeLoad.fadeOut(200);
				return layer.msg(loadFailedText(xhr));
			});
		}
	}

	function tabDelete(elem, id, callback) {
		var $box = $(".layui-tab[lay-filter='" + elem + "']");
		var removeTab = $box.find(".layui-tab-title li[lay-id='" + id + "']");
		if (!removeTab.length) return false;

		var wasActive = removeTab.hasClass("layui-this");
		var nextNode = removeTab.next("li");
		var prevNode = removeTab.prev("li");

		// 修复：关闭标签时销毁业务页生命周期（定时器/事件/弹层），防内存泄漏
		page.destroy(String(id));

		tabData = tabData.filter(function (item) {
			return item.id != id;
		})

		removeTab.remove();
		var tabContent = $box.find("*[id='" + id + "']").parent();
		tabContent.remove();

		if (wasActive) {
			var currId;
			if (nextNode.length) {
				currId = nextNode.attr("lay-id");
			} else if (prevNode.length) {
				currId = prevNode.attr("lay-id");
			}
			if (currId != null) {
				(nextNode.length ? nextNode : prevNode).addClass("layui-this");
				$("#" + elem + " [id='" + currId + "']").parent().addClass("layui-show");
				tabDataCurrent = currId;
				page.setActive(currId);
				if (typeof callback === "function") callback(currId);
			} else {
				tabDataCurrent = 0;
				page.setActive('_single');
			}
		}

		persistTabData();
		// 关闭标签后可能不再溢出，刷新滚动钮显隐/禁用态
		updateRollState({ elem: elem });
	}

	/**
	 * @since Pear Admin 4.0
	 */
	function createTab(option) {

		var type = "";
		if (option.roll == true) {
			type = "layui-tab-roll";
		}
		if (option.tool != false) {
			type = "layui-tab-tool";
		}
		if (option.roll == true && option.tool != false) {
			type = "layui-tab-rollTool";
		}
		var tab = '<div class="pear-tab-page ' + type + ' layui-tab" lay-filter="' + option.elem +
			'" lay-allowClose="true">';

		var headers = '<ul class="layui-tab-title">';
		var content = '<div class="layui-tab-content">';
		var loading = '<div class="pear-tab-page-loading"><div class="ball-loader"><span></span><span></span><span></span><span></span></div></div>'
		var control = `<div class="layui-tab-control">
							<li class="layui-tab-prev layui-icon layui-icon-left" data-i18n-title="tab.scrollLeft" data-i18n-aria="tab.scrollLeft" title="${escapeHtml(lang.t('tab.scrollLeft'))}" aria-label="${escapeHtml(lang.t('tab.scrollLeft'))}"></li>
							<li class="layui-tab-next layui-icon layui-icon-right" data-i18n-title="tab.scrollRight" data-i18n-aria="tab.scrollRight" title="${escapeHtml(lang.t('tab.scrollRight'))}" aria-label="${escapeHtml(lang.t('tab.scrollRight'))}"></li>
							<li class="layui-tab-tool layui-icon layui-icon-down" data-i18n-title="tab.tabActions" data-i18n-aria="tab.tabActions" title="${escapeHtml(lang.t('tab.tabActions'))}" aria-label="${escapeHtml(lang.t('tab.tabActions'))}"></li>
						</div>`;

		// 处 理 选 项 卡 头 部
		var index = 0;

		$.each(option.data, function (i, item) {

			var itemId = escapeHtml(item.id);
			var itemUrl = escapeHtml(item.url);
			var itemType = escapeHtml(item.type);
			var isIframe = item.type === "_iframe";
			var titleItem = `<li lay-id="${itemId}" class="${option.index == index ? 'layui-this' : ''}">
								<span class="pear-tab-page-active"></span>
								<span class="${item.close ? 'able-close' : 'disable-close'} title"${titleDataAttrs(item)}>
									${escapeHtml(pickTitle(item))}
								</span>
                                <i class="layui-icon layui-unselect layui-tab-close" role="button" tabindex="0" data-i18n-title="tab.closeTab" data-i18n-aria="tab.closeTab" title="${escapeHtml(lang.t('tab.closeTab'))}" aria-label="${escapeHtml(lang.t('tab.closeTab'))}">ဆ</i></li>`;

			headers += titleItem;

			if (isIframe) {
				if (/^\s*(?:javascript|vbscript):/i.test(String(item.url || ''))) {
					content += `<div class="${option.index == index ? 'layui-show' : ''} layui-tab-item"><div class="pear-page-error" data-i18n="tab.unsupportedUrl">${escapeHtml(lang.t('tab.unsupportedUrl'))}</div></div>`;
				} else {
					content += `<div class="${option.index == index ? 'layui-show' : ''} layui-tab-item"><iframe id="${itemId}" type="${itemType}" data-frameid="${itemId}" scrolling="auto" frameborder="0" src="${itemUrl}" style="width:100%;height:100%;" allowfullscreen="true"></iframe></div>`
				}
			} else {

				// 修复：去掉同步 Ajax（async:false 会卡死 UI）。
				// 先放占位容器，稍后由 fillPanel 异步填充（激活页优先，preload 控制其余）。
				content += `<div class="${option.index == index ? 'layui-show' : ''} layui-tab-item"><div id="${itemId}" type="${itemType}" data-frameid="${itemId}" data-src="${itemUrl}" data-loaded="0"></div></div>`;
			}

			index++;
		});

		headers += '</ul>';
		content += '</div>';

		tab += headers;
		tab += control;
		tab += content;
		tab += loading;
		tab += '</div>';
		tab += ''
		return tab;
	}

	/**
	 * @private 维护滚动钮状态：
	 * - 标签未溢出时隐藏 prev/next（tool 下拉钮不受影响）
	 * - 滚动到最左/最右时给按钮加 layui-disabled 禁用态
	 */
	function updateRollState(option) {
		var $box = $(".layui-tab[lay-filter='" + option.elem + "']");
		var title = $box.find(".layui-tab-title")[0];
		if (!title) return;
		var overflow = title.scrollWidth > title.clientWidth + 1;
		$box.toggleClass("layui-tab-overflow", overflow);
		$box.find(".layui-tab-prev").toggleClass("layui-disabled",
			title.scrollLeft <= 0);
		$box.find(".layui-tab-next").toggleClass("layui-disabled",
			title.scrollLeft + title.clientWidth >= title.scrollWidth - 1);
	}

	function rollPage(d, option) {
		var $tabTitle = $('#' + option.elem + '  .layui-tab-title');
		var left = $tabTitle.scrollLeft();
		if ('left' === d) {
			$tabTitle.animate({
				scrollLeft: left - 450
			}, 200, function () { updateRollState(option); });
		} else {
			$tabTitle.animate({
				scrollLeft: left + 450
			}, 200, function () { updateRollState(option); });
		}
	}

	function closeEvent(option) {
		$(".layui-tab[lay-filter='" + option.elem + "']").on("click", ".layui-tab-close", function () {
			var layid = $(this).parent().attr("lay-id");
			tabDelete(option.elem, layid, option.closeEvent, option);
		})
		// 关闭按钮是 <i>，补键盘操作（Enter / 空格），避免只能鼠标点击
		$(".layui-tab[lay-filter='" + option.elem + "']").on("keydown", ".layui-tab-close", function (event) {
			if (event.keyCode === 13 || event.keyCode === 32) {
				event.preventDefault();
				$(this).trigger("click");
			}
		})
	}

	/**
	 * @since 4.0.4
	 *
	 * 异步填充单个标签面板（去 iframe 统一走 page 模块）：
	 * - 先 page.setActive(tabId)，保证业务页 register() 挂到正确的标签
	 * - page.injectHtml 会执行内联/外链脚本并登记生命周期
	 */
	function fillPanel(option, item) {
		var $panel = $("#" + option.elem + " [id='" + item.id + "']");
		if (!$panel.length || item.type === "_iframe") return Promise.resolve();
		if ($panel.attr("data-loaded") === "1") return Promise.resolve();
		// 并发去重：防止菜单点击与 render/click 懒加载同时触发两次 loadHtml（脚本会执行两遍）
		if ($panel.attr("data-loading") === "1") return Promise.resolve();
		$panel.attr("data-loading", "1");

		// 透传可选 id 隔离开关
		page.option.scopeId = option.scopeId === true;
		return page.loadHtml(item.url).then(function (html) {
			// 标签可能在请求期间已被关闭
			if (!$panel.closest('body').length) return false;
			return page.injectHtml(html, $panel, item.url).then(function () {
				if (!$panel.closest('body').length) return false;
				$panel.attr("data-loaded", "1").removeAttr("data-loading");
				element.init();
				return true;
			});
		}).catch(function (xhr) {
			if (!$panel.closest('body').length) return;
			$panel.attr("data-loaded", "1").removeAttr("data-loading");
			$panel.html('<div class="pear-page-error">' + escapeHtml(loadFailedText(xhr)) + '</div>');
			layer.msg(loadFailedText(xhr));
		});
	}

	function menuEvent(option, index) {

		$("#" + option.elem + "closeThis").click(function () {
			var currentTab = contextTabDOM;

			if (currentTab.find("span").is(".able-close")) {
				var currentId = currentTab.attr("lay-id");
				tabDelete(option.elem, currentId, option.closeEvent, option);
			} else {
				layer.msg("当前页面不允许关闭", {
					icon: 3,
					time: 800
				})
			}
			layer.close(index);
		})

		$("#" + option.elem + "closeOther").click(function () {
			var currentId = contextTabDOM.attr("lay-id");
			var tabtitle = $(".layui-tab[lay-filter='" + option.elem + "'] .layui-tab-title li");
			$.each(tabtitle, function (i) {
				if ($(this).attr("lay-id") != currentId) {
					if ($(this).find("span").is(".able-close")) {
						tabDelete(option.elem, $(this).attr("lay-id"), option.closeEvent,
							option);
					}
				}
			})
			layer.close(index);
		})

		$("#" + option.elem + "closeAll").click(function () {
			var tabtitle = $(".layui-tab[lay-filter='" + option.elem + "'] .layui-tab-title li");
			$.each(tabtitle, function (i) {
				if ($(this).find("span").is(".able-close")) {
					tabDelete(option.elem, $(this).attr("lay-id"), option.closeEvent, option);
				}
			})
			layer.close(index);
		})
	}

	function mousewheelAndTouchmoveHandler(option) {
		var $bodyTab = $("body .layui-tab[lay-filter='" + option.elem + "'] .layui-tab-title")
		var $tabTitle = $('#' + option.elem + '  .layui-tab-title');
		var mouseScrollStep = 100
		// 鼠标滚轮
		$bodyTab.on("mousewheel DOMMouseScroll", function (e) {
			e.originalEvent.preventDefault()
			var delta = (e.originalEvent.wheelDelta && (e.originalEvent.wheelDelta > 0 ? "top" :
				"down")) || // chrome & ie
				(e.originalEvent.detail && (e.originalEvent.detail > 0 ? "down" : "top")); // firefox
			var scrollLeft = $tabTitle.scrollLeft();

			if (delta === "top") {
				scrollLeft -= mouseScrollStep
			} else if (delta === "down") {
				scrollLeft += mouseScrollStep
			}
			$tabTitle.scrollLeft(scrollLeft)
		});

		// 触摸移动
		var touchX = 0;
		$bodyTab.on("touchstart", function (e) {
			var touch = e.originalEvent.targetTouches[0];
			touchX = touch.pageX
		})
		$bodyTab.on("touchmove", function (e) {
			var event = e.originalEvent;
			if (event.targetTouches.length > 1) return;
			event.preventDefault();
			var touch = event.targetTouches[0];
			var distanceX = touchX - touch.pageX
			var scrollLeft = $tabTitle.scrollLeft();
			touchX = touch.pageX
			$tabTitle.scrollLeft(scrollLeft += distanceX)
		});
	}

	exports(MOD_NAME, new tabPage());
})
