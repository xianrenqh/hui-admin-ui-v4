layui.define(['table', 'jquery', 'element', 'tools', 'lang'], function (exports) {
	"use strict";

	var MOD_NAME = 'menu',
		$ = layui.jquery,
		tools = layui.tools,
		element = layui.element,
		lang = layui.lang,
		escapeHtml = tools.escapeHtml;

	function safeHref(url) {
		var value = String(url == null ? '' : url).trim();
		return /^javascript:|^vbscript:/i.test(value) ? 'javascript:;' : escapeHtml(value);
	}

	/** 英文属性值用引号转义更稳妥 */
	function escapeAttr(value) {
		return escapeHtml(value).replace(/"/g, '&quot;');
	}

	/** 按当前语言挑选菜单文案 */
	function pickTitle(item) {
		var en = lang && lang.get && lang.get().indexOf('en') === 0 && item.titleEn;
		return escapeHtml(en ? item.titleEn : item.title);
	}

	/** 输出中英文双标题属性；调用处需先用 '"' 补上前一个 menu-id 属性的收尾引号 */
	function titleAttrs(item) {
		var attrs = ' menu-title="' + escapeAttr(item.title) + '"';
		if (item.titleEn) attrs += ' menu-title-en="' + escapeAttr(item.titleEn) + '"';
		return attrs;
	}

	var menu = function (opt) {
		this.option = opt;
	};

	menu.prototype.render = function (opt) {

		var option = {
			elem: opt.elem,
			// 修复 issue #I8TA60/#IAG7PA：原 `opt.async || true` 恒为 true，导致配置 async:false（使用本地 data 渲染）失效
			async: opt.async === undefined || opt.async === null ? true : opt.async,
			parseData: opt.parseData,
			url: opt.url,
			method: opt.method ? opt.method : "GET",
			defaultOpen: opt.defaultOpen,
			defaultSelect: opt.defaultSelect,
			control: opt.control,
			controlWidth: opt.controlWidth ? opt.controlWidth : "auto",
			defaultMenu: opt.defaultMenu || 0,
			accordion: opt.accordion,
			height: opt.height || "100%",
			theme: opt.theme || "dark-theme",
			data: opt.data ? opt.data : [],
			change: opt.change ? opt.change : function () { },
			done: opt.done ? opt.done : function () { }
		}

		var tempDone = option.done;

		option.done = function () {
			if (option.control) {
				rationalizeHeaderControlWidthAuto(option);
			}
			tempDone();
		}

		// data 为数组时按静态数据渲染；data 为字符串时按地址加载
		if ($.isArray(option.data)) {
			renderMenu(option);
		} else if (option.async || typeof option.data === "string") {
			var request = option.method === "GET" ? getData(option.url || option.data) : postData(option.url || option.data);
			request.then(function (data) {
				option.data = data;
				renderMenu(option);
			}).catch(function (xhr) {
				renderMenuError(option, xhr);
			});
		} else {
			renderMenu(option);
		}

		$("#" + opt.elem).height(option.height)

		setTimeout(function () {
			$("#" + opt.control + " .control").on("mousewheel DOMMouseScroll", function (event) {

				var delta = (event.originalEvent.wheelDelta && (event.originalEvent.wheelDelta > 0 ? 1 : -1)) || // chrome & ie
					(event.originalEvent.detail && (event.originalEvent.detail > 0 ? -1 : 1)); // firefox

				if (delta > 0) {
					for (var num = 1; num < 20; num++) {
						setTimeout(function () {
							if ($("#" + opt.control + " .control ul").css('left').replace("px", "") < 0) {
								$("#" + opt.control + " .control ul").css("left", "+=2px");
							}
						}, 10)
					}
				} else if (delta < 0) {
					if (((Number)($("#" + opt.control + " .control ul").css("left").replace("px", "")) + ($("#" + opt.control + " .control ul").width() - $("#" + opt.control + " .control").width())) > 0) {
						for (var num = 1; num < 20; num++) {
							setTimeout(function () {
								$("#" + opt.control + " .control ul").css("left", "-=2px");
							}, 10)
						}
					}
				}
			});
		}, 1000)

		return new menu(option);
	}

	menu.prototype.cache = function () {
		return this.option.data;
	}

	menu.prototype.click = function (clickEvent) {
		var _this = this;
		$("body").on("click", "#" + _this.option.elem + " .site-demo-active", function () {
			var dom = $(this);
			var data = {
				menuId: dom.attr("menu-id"),
				menuTitle: dom.attr("menu-title"),
				menuTitleEn: dom.attr("menu-title-en") || undefined,
				menuPath: dom.attr("menu-title"),
				menuIcon: dom.attr("menu-icon"),
				menuUrl: dom.attr("menu-url"),
				menuType: dom.attr("menu-type"),
				menuOpenType: dom.attr("menu-open-type")
			};
			var doms = hash(dom);
			if (doms != null) {
				if (doms.text() != '') {
					data['menuPath'] = doms.find("span").text() + " / " + data['menuPath'];
				}
			}
			if (doms != null) {
				var domss = hash(doms);
				if (domss != null) {
					if (domss.text() != '') {
						data['menuPath'] = domss.find("span").text() + " / " + data['menuPath'];
					}
				}
			}
			if (domss != null) {
				var domsss = hash(domss);
				if (domsss != null) {
					if (domsss.text() != '') {
						data['menuPath'] = domsss.find("span").text() + " / " + data['menuPath'];
					}
				}
			}
			if ($("#" + _this.option.elem).is(".pear-nav-mini")) {
				var parentLink = $(this).parent().parent().parent().children("a");
				if (_this.option.accordion) {
					activeMenus = parentLink;
				} else {
					activeMenus = (activeMenus || $()).add(parentLink);
				}
			}
			clickEvent(dom, data);
		})
	}

	function hash(dom) {
		var d = dom.parent().parent().prev();
		if (d.prop("tagName") === "UL") {
			return null;
		}
		return d;
	}

	menu.prototype.skin = function (skin) {
		var menu = $(".pear-nav-tree[lay-filter='" + this.option.elem + "']").parent();
		menu.removeClass("dark-theme");
		menu.removeClass("light-theme");
		menu.addClass(skin);
	}

	menu.prototype.selectItem = function (pearId) {
		if (this.option.control != false) {
			$("#" + this.option.elem + " a[menu-id='" + pearId + "']").parents(".layui-side-scroll ").find("ul").css({
				display: "none"
			});
			$("#" + this.option.elem + " a[menu-id='" + pearId + "']").parents(".layui-side-scroll ").find(".layui-this").removeClass(
				"layui-this");
			$("#" + this.option.elem + " a[menu-id='" + pearId + "']").parents("ul").css({
				display: "block"
			});
			var controlId = $("#" + this.option.elem + " a[menu-id='" + pearId + "']").parents("ul").attr("pear-id");
			if (controlId != undefined) {
				$("#" + this.option.control).find(".layui-this").removeClass("layui-this");
				$("#" + this.option.control).find("[pear-id='" + controlId + "']").addClass("layui-this");
			}
		}

		$("#" + this.option.elem + " a[menu-id='" + pearId + "']").parents(".pear-nav-tree").find(".layui-this").removeClass(
			"layui-this");
		if (!$("#" + this.option.elem).is(".pear-nav-mini")) {
			var openEle = null;
			var openEleHeight = 0;
			$($("#" + this.option.elem + " a[menu-id='" + pearId + "']").parents('.layui-nav-child').get().reverse()).each(function () {
				if (!$(this).parent().is('.layui-nav-itemed')) {
					if (openEleHeight == 0) {
						openEle = $(this);
					} else {
						$(this).parent().addClass('layui-nav-itemed');
						$(this).css({
							height: 'auto',
						});
					}
					openEleHeight += $(this).children("dd").length * 48;
				}
			});
			if (this.option.accordion) {
				if (openEleHeight > 0) {
					var currentDom = openEle.parent().siblings('.layui-nav-itemed').children(".layui-nav-child");
					currentDom.animate({
						height: "0px"
					}, 240, function () {
						currentDom.css({
							height: "auto"
						});
						$(this).parent().removeClass("layui-nav-itemed");
						$(this).find('.layui-nav-itemed').removeClass("layui-nav-itemed");
					});
				}
			}
			if (openEleHeight > 0) {
				openEle.parent().addClass("layui-nav-itemed");
				openEle.height(0);
				openEle.animate({
					height: openEleHeight + "px"
				}, 240, function () {
					$(this).css({ height: 'auto' });
				});
			}
		}
		$("#" + this.option.elem + " a[menu-id='" + pearId + "']").parent().addClass("layui-this");
	}

	var activeMenus;
	menu.prototype.collapse = function (time) {
		var elem = this.option.elem;
		var config = this.option;
		if ($("#" + this.option.elem).is(".pear-nav-mini")) {
			$.each(activeMenus, function (i, item) {
				$("#" + elem + " a[menu-id='" + $(this).attr("menu-id") + "']").parent().addClass("layui-nav-itemed");
			})
			$("#" + this.option.elem).removeClass("pear-nav-mini");
			$("#" + this.option.elem).animate({
				width: "220px"
			}, 180);
			isHoverMenu(false, config);
			var that = this;
			$("#" + this.option.elem)
				.promise()
				.done(function () {
					if (that.option.control) {
						rationalizeHeaderControlWidth(that.option);
					}
				})
		} else {
			activeMenus = $("#" + this.option.elem).find(".layui-nav-itemed>a");
			$("#" + this.option.elem).find(".layui-nav-itemed").removeClass("layui-nav-itemed");
			$("#" + this.option.elem).addClass("pear-nav-mini");
			$("#" + this.option.elem).animate({
				width: "60px"
			}, 400);
			var that = this;
			$("#" + this.option.elem)
				.promise()
				.done(function () {
					isHoverMenu(true, config);
					if (that.option.control) {
						rationalizeHeaderControlWidth(that.option);
					}
				})
		}
	}

	function getData(url) {
		return new Promise(function (resolve, reject) {
			var symbol = String(url).indexOf('?') !== -1 ? '&' : '?';
			$.get(String(url) + symbol + "fresh=" + Math.random()).done(resolve).fail(reject);
		});
	}

	function postData(url) {
		return new Promise(function (resolve, reject) {
			var symbol = String(url).indexOf('?') !== -1 ? '&' : '?';
			$.post(String(url) + symbol + "fresh=" + Math.random(), null, null, "json").done(resolve).fail(reject);
		});
	}

	function renderMenu(option) {
		if (!$.isArray(option.data)) {
			option.data = [];
		}
		if (typeof option.parseData === "function") {
			option.parseData(option.data);
		}
		if (option.data.length > 0) {
			if (option.control != false) {
				createMenuAndControl(option);
			} else {
				createMenu(option);
			}
		}
		element.init();
		option.done();
	}

	function renderMenuError(option, xhr) {
		console.error('[hui.menu] 菜单加载失败:', option.url || option.data, xhr);
		$("#" + option.elem).html('<div class="pear-menu-error" data-i18n="menu.loadFailed">' +
			escapeHtml(lang.t('menu.loadFailed')) + '</div>');
		element.init();
		option.done();
	}

	/**
	 * @since 4.0.16
	 *
	 * 语言切换后按 menu-title / menu-title-en 属性改写侧边菜单与多系统菜单的文本
	 */
	menu.prototype.refreshTitles = function () {
		var english = lang.get().indexOf('en') === 0;
		var $scope = $("#" + this.option.elem).add("#" + this.option.control);
		$scope.find("[menu-id]").each(function () {
			var $dom = $(this);
			var zh = $dom.attr("menu-title");
			if (!zh) return;
			var en = $dom.attr("menu-title-en");
			var text = english && en ? en : zh;
			var $span = $dom.children("span").first();
			if ($span.length && $span.text() !== text) {
				$span.text(text);
			}
		});

		// 多系统菜单：切换项与当前系统标题
		if (this.option.control) {
			var $control = $("#" + this.option.control);
			$control.find(".pear-nav-control [pear-title-zh]").each(function () {
				var $item = $(this);
				var zh = $item.attr("pear-title-zh");
				var en = $item.attr("pear-title-en");
				var text = english && en ? en : zh;
				$item.children("a").text(text);
				$item.attr("pear-title", text);
			});
			// 以当前可见的菜单树为准回填多系统标题，避免依赖 layui-this 的 DOM 差异
			var activeId = null;
			$("#" + this.option.elem + " .pear-nav-tree").each(function () {
				if (activeId === null && getComputedStyle(this).display !== "none") {
					activeId = $(this).attr("pear-id");
				}
			});
			if (activeId !== null) {
				var $active = $control.find('.pear-nav-control li[pear-id="' + activeId + '"]').first();
				if ($active.length) {
					$control.find(".pe-title").text($active.children("a").text());
				}
			}
		}
		return this;
	}

	function createMenu(option) {
		var menuHtml = '<div style="height:100%!important;" class="pear-side-scroll layui-side-scroll ' + option.theme + '"><ul lay-filter="' + option.elem +
			'" class="layui-nav arrow   pear-menu layui-nav-tree pear-nav-tree" ' + (option.accordion ? "lay-accordion" : "") + '>'
		$.each(option.data, function (i, item) {
			var content = '<li class="layui-nav-item' + (i == option.defaultOpen ? ' layui-nav-itemed' : '') + '">';
			var href = "javascript:;";
			var target = "";
			var className = "site-demo-active";
			if (item.openType == "_blank" && item.type == 1) {
				href = safeHref(item.href);
				target = "target='_blank' rel='noopener noreferrer'";
				className = "";
			}
			var id = escapeHtml(item.id);
			var title = pickTitle(item);
			var icon = escapeHtml(item.icon);
			if (item.type == 0) {
				// 创 建 目 录 结 构
				content += '<a  href="javascript:;" menu-type="' + escapeHtml(item.type) + '" menu-id="' + id +
					'"' + titleAttrs(item) + '"><i class="' + icon + '"></i><span>' + title + '</span></a>';
			} else if (item.type == 1) {
				content += '<a class="' + className + '" menu-type="' + escapeHtml(item.type) + '" menu-open-type="' + escapeHtml(item.openType) + '"  menu-url="' + safeHref(item.href) + '" menu-id="' +
					id +
					'"' + titleAttrs(item) + '  href="' + href + '"  ' + target + '><i class="' + icon +
					'"></i><span>' + title + '</span></a>';
			}
			// 调 用 递 归 方 法 加 载 无 限 层 级 的 子 菜 单 
			content += loadchild(item);
			// 结 束 一 个 根 菜 单 项
			content += '</li>';
			menuHtml += content;
		});
		// 结 束 菜 单 结 构 的 初 始 化
		menuHtml += "</ul></div>";
		// 将 菜 单 拼 接 到 初 始 化 容 器 中
		$("#" + option.elem).html(menuHtml);
	}

	function createMenuAndControl(option) {
		var controlWidth = parseInt(option.controlWidth, 10);
		var controlStyle = isNaN(controlWidth) ? '' : 'width: ' + controlWidth + 'px;';
		var control = '<div style="' + controlStyle + 'white-space: nowrap;overflow-x: scroll;overflow: hidden;" class="control"><ul class="layui-nav pear-nav-control pc layui-hide-xs" style="width: fit-content;">';
		var controlPe = '<ul class="layui-nav pear-nav-control layui-hide-sm">';
		// 声 明 头 部
		var menu = '<div class="layui-side-scroll ' + option.theme + '">'
		// 开 启 同 步 操 作
		var index = 0;
		var controlItemPe = '<dl class="layui-nav-child">';
		$.each(option.data, function (i, item) {
			var menuItem = '';
			var controlItem = '';
			var itemId = escapeHtml(item.id);
			var itemTitle = pickTitle(item);
			var itemTitleAttrs = ' pear-title="' + itemTitle + '" pear-title-zh="' + escapeAttr(item.title) + '"' +
				(item.titleEn ? ' pear-title-en="' + escapeAttr(item.titleEn) + '"' : '');
			var itemHref = safeHref(item.href);
			if (i === option.defaultMenu) {
				controlItem = '<li pear-href="' + itemHref + '"' + itemTitleAttrs + ' pear-id="' + itemId +
					'" class="layui-this layui-nav-item"><a href="#">' + itemTitle + '</a></li>';
				menuItem = '<ul  pear-id="' + itemId + '" lay-filter="' + option.elem +
					'" class="layui-nav arrow layui-nav-tree pear-nav-tree">';

				controlPe += '<li class="layui-nav-item"><a class="pe-title" href="javascript:;" >' + itemTitle + '</a>';

				controlItemPe += '<dd  pear-href="' + itemHref + '"' + itemTitleAttrs + ' pear-id="' + itemId +
					'"><a href="javascript:void(0);">' + itemTitle + '</a></dd>';
			} else {

				controlItem = '<li  pear-href="' + itemHref + '"' + itemTitleAttrs + ' pear-id="' + itemId +
					'" class="layui-nav-item"><a href="#">' + itemTitle + '</a></li>';

				menuItem = '<ul style="display:none" pear-id="' + itemId + '" lay-filter="' + option.elem +
					'" class="layui-nav arrow layui-nav-tree pear-nav-tree">';

				controlItemPe += '<dd pear-href="' + itemHref + '"' + itemTitleAttrs + ' pear-id="' + itemId +
					'"><a href="javascript:void(0);">' + itemTitle + '</a></dd>';

			}
			index++;
			$.each(item.children || [], function (i, note) {
				// 创 建 每 一 个 菜 单 项
				var content = '<li class="layui-nav-item" >';
				var href = "javascript:;";
				var target = "";
				var className = "site-demo-active";
				if (note.openType == "_blank" && note.type == 1) {
					href = safeHref(note.href);
					target = "target='_blank' rel='noopener noreferrer'";
					className = "";
				}
				var noteId = escapeHtml(note.id);
				var noteTitle = pickTitle(note);
				var noteIcon = escapeHtml(note.icon);
				// 判 断 菜 单 类 型 0 是 不可跳转的目录 1 是 可 点 击 跳 转 的 菜 单
				if (note.type == 0) {
					// 创 建 目 录 结 构
					content += '<a  href="javascript:;" ' + target + ' menu-type="' + escapeHtml(note.type) + '" menu-id="' + noteId +
						'"' + titleAttrs(note) + '><i class="' + noteIcon + '"></i><span>' + noteTitle +
						'</span></a>';
				} else if (note.type == 1) {
					// 创 建 菜 单 结 构
					content += '<a ' + target + ' class="' + className + '" menu-open-type="' + escapeHtml(note.openType) + '" menu-type="' + escapeHtml(note.type) + '" menu-url="' + safeHref(note.href) +
						'" menu-id="' + noteId +
						'"' + titleAttrs(note) + ' href="' + href + '"><i class="' + noteIcon +
						'"></i><span>' + noteTitle + '</span></a>';
				}
				content += loadchild(note);
				content += '</li>';
				menuItem += content;
			})
			menu += menuItem + '</ul>';
			control += controlItem;
		})
		controlItemPe += "</li></dl></ul>"
		controlPe += controlItemPe;
		$("#" + option.control).html(control + "</div>");
		$("#" + option.control).append(controlPe);
		$("#" + option.elem).html(menu);
		$("#" + option.control + " .pear-nav-control").on("click", "[pear-id]", function () {
			$("#" + option.elem).find(".pear-nav-tree").css({
				display: 'none'
			});
			$("#" + option.elem).find(".pear-nav-tree[pear-id='" + $(this).attr("pear-id") + "']").css({
				display: 'block'
			});
			$("#" + option.control).find(".pe-title").text($(this).attr("pear-title"));
			option.change($(this).attr("pear-id"), $(this).attr("pear-title"), $(this).attr("pear-href"))
		})
	}

	/** 加载子菜单 (递归)*/
	function loadchild(obj, depth) {
		// 判 单 是 否 是 菜 单， 如 果 是 菜 单 直 接 返 回
		if (obj.type == 1) {
			return "";
		}
		depth = depth || 1;
		// 创 建 子 菜 单 结 构
		var content = '<dl class="layui-nav-child">';
		// 如 果 嵌 套 不 等 于 空 
		if (obj.children != null && obj.children.length > 0) {
			// 遍 历 子 项 目
			$.each(obj.children, function (i, note) {
				// 创 建 子 项 结 构，depth 供 CSS 做逐级缩进
				content += '<dd style="--pear-menu-depth:' + depth + '">';
				var href = "javascript:;";
				var target = "";
				var className = "site-demo-active";
				if (note.openType == "_blank" && note.type == 1) {
					href = safeHref(note.href);
					target = "target='_blank' rel='noopener noreferrer'";
					className = "";
				}
				var noteId = escapeHtml(note.id);
				var noteTitle = pickTitle(note);
				var noteIcon = escapeHtml(note.icon);
				// 判 断 子 项 类 型
				if (note.type == 0) {
					// 创 建 目 录 结 构
					content += '<a ' + target + '  href="javascript:;" menu-type="' + escapeHtml(note.type) + '" menu-id="' + noteId +
						'"' + titleAttrs(note) + '><i class="' + noteIcon + '"></i><span>' + noteTitle + '</span></a>';
				} else if (note.type == 1) {
					// 创 建 菜 单 结 构
					content += '<a ' + target + ' class="' + className + '" menu-open-type="' + escapeHtml(note.openType) + '" menu-type="' + escapeHtml(note.type) + '" menu-url="' + safeHref(note.href) +
						'" menu-id="' + noteId + '"' + titleAttrs(note) + ' menu-icon="' + noteIcon + '" href="' + href +
						'" ><i class="' + noteIcon + '"></i><span>' + noteTitle + '</span></a>';
				}
				// 加 载 子 项 目 录
				content += loadchild(note, depth + 1);
				// 结 束 当 前 子 菜 单
				content += '</dd>';
			});
			// 封 装
		} else {
			content += '<dd style="background-color: transparent!important;"><a style="background-color: transparent!important;margin-left: 26px" data-i18n="menu.empty">' +
				escapeHtml(lang.t('menu.empty')) + '</a></dd>';
		}
		content += '</dl>';
		return content;
	}

	/** 二 级 悬 浮 菜 单*/
	function isHoverMenu(b, option) {
		if (b) {
			var navItem = "#" + option.elem + ".pear-nav-mini .layui-nav-item";
			var navChildDl = navItem + " .layui-nav-child>dl";
			var navChildDd = navItem + " .layui-nav-child>dd";

			$(navItem + "," + navChildDd).mouseenter(function () {
				var _this = $(this);
				_this.siblings().find(".layui-nav-child")
					.removeClass("layui-nav-hover").css({
						left: 0,
						top: 0
					});
				_this.children(".layui-nav-child").addClass("layui-nav-hover");
				var height = $(window).height();
				var topLength = _this.offset().top;
				var thisHeight = _this.children(".layui-nav-child").height();
				if ((thisHeight + topLength) > height) {
					topLength = height - thisHeight - 10;
				}
				var left = _this.offset().left + 60;
				if (!_this.hasClass("layui-nav-item")) {
					left = _this.offset().left + _this.width();
				}
				_this.children(".layui-nav-child").offset({
					top: topLength,
					left: left
				});
			});

			$(navItem + "," + navChildDl).mouseleave(function () {
				var _this = $(this);
				_this.closest('.layui-nav-item')
					.find(".layui-nav-child")
					.removeClass("layui-nav-hover")
					.css({
						left: 0,
						top: 0
					});
			});

		} else {
			$("#" + option.elem + " .layui-nav-item").off('mouseenter').unbind('mouseleave');
			$("#" + option.elem + " dd").off('mouseenter').unbind('mouseleave');
		}
	}

	function rationalizeHeaderControlWidth(option) {
		var $headerControl = $("#" + option.control);
		var $nextEl = $headerControl.next();
		var rationalizeWidth;
		if ($nextEl.length) {
			rationalizeWidth = $nextEl.position().left - $headerControl.position().left;
		} else {
			rationalizeWidth = $headerControl.parent().innerWidth() - $headerControl.position().left;
		}

		if (option.controlWidth && rationalizeWidth >= option.controlWidth) {
			rationalizeWidth = option.controlWidth;
		}
		$("#" + option.control + " .control").css({ "width": rationalizeWidth, "transition": "width .15s" });
	}

	function rationalizeHeaderControlWidthAuto(option) {
		$(window).on('resize', function () {
			rationalizeHeaderControlWidth(option);
		})
		$(document).ready(function () {
			setTimeout(() => {
				rationalizeHeaderControlWidth(option);
			}, 1000);
		});
	}

	exports(MOD_NAME, new menu());
})