layui.define(['jquery', 'tools', 'layer', 'form', 'lang'], function (exports) {
	"use strict";

	/**
	 * @since Pear Admin 4.0
	 * 
	 * Button component
	 * */
	var MOD_NAME = 'menuSearch',
		tools = layui.tools,
		layer = layui.layer,
		form = layui.form,
		lang = layui.lang,
		escapeHtml = tools.escapeHtml,
		$ = layui.jquery;

	var menuSearch = function (opt) {
		this.option = opt;
	};

	/**
	 * @since Pear Admin 4.0
	 * 
	 * Button start loading
	 * */
	menuSearch.prototype.render = function (opt) {

		var options = {
			select: opt.select,
			elem: opt.elem,
			dataProvider: opt.dataProvider,
		}

		$('body').on("click", options.elem, function () {

			var _html = [
				`<div class="menu-search-content">
				  <div class="layui-form menu-search-input-wrapper">
				    <div class=" layui-input-wrap layui-input-wrap-prefix">
				      <div class="layui-input-prefix">
				        <i class="layui-icon layui-icon-search"></i>
				      </div>
				      <input type="text" name="menuSearch" value="" data-i18n-placeholder="search.placeholder" placeholder="${escapeHtml(lang.t('search.placeholder'))}" autocomplete="off" class="layui-input" lay-affix="clear">
				    </div>
				  </div>
				  <div class="menu-search-no-data" data-i18n="search.noData">${escapeHtml(lang.t('search.noData'))}</div>
				  <ul class="menu-search-list">
				  </ul>
				  <div class="menu-search-tips">
				    <div>
				      <span class="mr-1" data-i18n="search.select">${escapeHtml(lang.t('search.select'))}</span><kbd class="mr-1 w-5"> ↑ </kbd><kbd class="mr-5 w-5"> ↓ </kbd>
				      <span class="mr-1" data-i18n="search.confirm">${escapeHtml(lang.t('search.confirm'))}</span><kbd class="mr-5"> Enter </kbd><span class="mr-1" data-i18n="search.close">${escapeHtml(lang.t('search.close'))}</span><kbd class="mr-1"> Esc </kbd>
				    </div>
				  </div>
				</div>`
			].join('');

			layer.open({
				type: 1,
				offset: "10%",
				area: ['600px'],
				title: false,
				closeBtn: 0,
				shadeClose: true,
				anim: 0,
				move: false,
				content: _html,
				success: function (layero, layeridx) {

					var $layer = layero;
					var $content = $(layero).children('.layui-layer-content');
					var $input = $(".menu-search-input-wrapper input");
					var $noData = $(".menu-search-no-data");
					var $list = $(".menu-search-list");
					var menuData = options.dataProvider();
					form.render();

					$layer.css("border-radius", "6px");
					$input.off("focus").focus();

					// 搜索输入事件
					$input.off("input").on("input", tools.debounce(function () {
						var keywords = $input.val().trim();
						var filteredMenus = filterHandle(menuData, keywords);

						if (filteredMenus.length) {
							var tiledMenus = tiledHandle(filteredMenus);
							var listHtml = createList(tiledMenus);
							$noData.css("display", "none");
							$list.html("").append(listHtml).children(":first").addClass("this")
						} else {
							$list.html("");
							$noData.css("display", "flex");
						}
						var currentHeight = $(".menu-search-content").outerHeight()
						$layer.css("height", currentHeight);
						$content.css("height", currentHeight);
					}, 500)
					)

					// 列表项选中：点击与回车共用，避免两条分支漏改字段
					function chooseFrom($li) {
						if ($li.attr("smenu-type") !== "1") return false;
						options.select({
							id: $li.attr("smenu-id"),
							title: $li.attr("smenu-title"),
							titleEn: $li.attr("smenu-title-en") || undefined,
							url: $li.attr("smenu-url"),
							type: $li.attr("smenu-type"),
							openType: $li.attr("smenu-open-type")
						});
						return true;
					}

					// 列表点击事件
					$list.off("click").on("click", "li", function () {
						if (chooseFrom($(this))) layer.close(layeridx);
					})

					$list.off('mouseenter').on("mouseenter", "li", function () {
						$(".menu-search-list li.this").removeClass("this");
						$(this).addClass("this");
					}).off("mouseleave").on("mouseleave", "li", function () {
						$(this).removeClass("this");
					})

					// 监听键盘事件
					$('.menu-search-content').off("keydown").keydown(function (e) {
						if (e.keyCode === 13) {
							e.preventDefault();
							var that = $(".menu-search-list li.this");
							if (!that.length) return;
							if (chooseFrom(that)) layer.close(layeridx);
						} else if (e.keyCode === 38) {
							e.preventDefault();
							var prevEl = $(".menu-search-list li.this").prev();
							$(".menu-search-list li.this").removeClass("this");
							if (prevEl.length !== 0) {
								prevEl.addClass("this");
							} else {
								$list.children().last().addClass("this");
							}
						} else if (e.keyCode === 40) {
							e.preventDefault();
							var nextEl = $(".menu-search-list li.this").next();
							$(".menu-search-list li.this").removeClass("this");
							if (nextEl.length !== 0) {
								nextEl.addClass("this");
							} else {
								$list.children().first().addClass("this");
							}
						} else if (e.keyCode === 27) {
							e.preventDefault();
							layer.close(layeridx);
						}
					})
				}
			})
		});

		return new menuSearch(options);
	}

	/**
	 * @since Pear Admin 4.0
	 * 
	 * 创建结果列表
	 */
	var createList = function (data) {
		var listHtml = '';
		$.each(data, function (index, item) {
			var info = item.info || {};
			listHtml += `<li smenu-open-type="${escapeHtml(info.openType)}" smenu-id="${escapeHtml(info.id)}" smenu-icon="${escapeHtml(info.icon)}" smenu-url="${escapeHtml(info.href)}" smenu-title="${escapeHtml(info.title)}" smenu-title-en="${escapeHtml(info.titleEn || '')}" smenu-type="${escapeHtml(info.type)}">
			   <span><i style="margin-right:10px" class="${escapeHtml(info.icon)}"></i>${escapeHtml(item.path)}</span>
			   <i class="layui-icon layui-icon-right"></i>
			 </li>`
		})
		return listHtml;
	}

	/**
	 * @since Pear Admin 4.0
	 * 
	 * Tree 转 path 列表
	 */
	var tiledHandle = function (data) {
		var tiledMenus = [];
		var english = lang.get().indexOf('en') === 0;
		var displayTitle = function (item) {
			return english && item.titleEn ? item.titleEn : item.title;
		};
		var treeTiled = function (data, content) {
			var path = "";
			var separator = " / ";
			if (!content) content = "";
			$.each(data, function (index, item) {
				if (item.children && item.children.length) {
					path += content + displayTitle(item) + separator;
					var childPath = treeTiled(item.children, path);
					path += childPath;
					if (!childPath) path = ""; // 重置路径
				} else {
					path += content + displayTitle(item)
					// 目录节点（type: 0）不可跳转，不进入搜索结果
					if (item.type == 1) {
						tiledMenus.push({ path: path, info: item });
					}
					path = ""; //重置路径
				}
			})
			return path;
		};
		treeTiled(data);

		return tiledMenus;
	}

	/**
	 * @since Pear Admin 4.0
	 * 
	 * 查询匹配算法
	 */
	var filterHandle = function (filterData, val) {
		if (!val) return [];
		var keyword = String(val).toLowerCase();
		var filteredMenus = [];
		filterData = $.extend(true, {}, filterData);
		// 中英文标题都参与匹配，切换语言后仍可用任一语言检索
		var hit = function (item) {
			var haystack = (String(item.title || '') + ' ' + String(item.titleEn || '')).toLowerCase();
			return haystack.indexOf(keyword) >= 0;
		};
		$.each(filterData, function (index, item) {
			if (item.children && item.children.length) {
				var children = filterHandle(item.children, val)
				var obj = $.extend({}, item, { children: children });
				if (children && children.length) {
					filteredMenus.push(obj);
				} else if (hit(item)) {
					item.children = []; // 父级匹配但子级不匹配,就去除子级
					filteredMenus.push($.extend({}, item));
				}
			} else if (hit(item)) {
				filteredMenus.push(item);
			}
		})
		return filteredMenus;
	}

	exports(MOD_NAME, new menuSearch());
});
