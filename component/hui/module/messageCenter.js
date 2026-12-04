layui.define(['table', 'jquery', 'element', 'dropdown', 'tools', 'lang'], function (exports) {
    "use strict";

    var MOD_NAME = 'messageCenter',
        $ = layui.jquery,
        tools = layui.tools,
        dropdown = layui.dropdown,
        lang = layui.lang,
        escapeHtml = tools.escapeHtml;

    var message = function (opt) {
        this.option = opt;
    };

    /**
     * 修复（相对 4.0.3）：
     * 1. 接口失败/超时不再静默（原版 code!=200 时连图标都不渲染）
     * 2. 兼容 code:200 / success:true / data 数组 三种返回
     * 3. 未读数以红点徽标显示
     */
    message.prototype.render = function (opt) {
        var option = {
            elem: opt.elem,
            url: opt.url ? opt.url : false,
            height: opt.height,
            data: opt.data
        }
        if (option.url != false) {
            $.ajax({ url: option.url, type: 'GET', cache: false }).done(function (result) {
                result = result || {};
                var data = result.data || result.list || [];
                if ($.isArray(result)) data = result;
                if (!$.isArray(data)) data = [];
                if (result.code == 200 || result.success || $.isArray(result)) {
                    option.data = data;

                    var unread = countUnread(data);
                    $(`${opt.elem}`).append(`<li class="layui-nav-item" lay-unselect="">
                        <a href="#" class="notice layui-icon layui-icon-notice" data-i18n-title="message.center" data-i18n-aria="message.center" title="${escapeHtml(lang.t('message.center'))}" aria-label="${escapeHtml(lang.t('message.center'))}"></a>
                        ${unread > 0 ? `<span class="pear-msg-badge">${unread > 99 ? '99+' : unread}</span>` : ''}
                        </li>`);

                    dropdown.render({
                        elem: option.elem,
                        align: "center",
                        content: createHtml(option),
                    })
                } else {
                    renderFallback(opt);
                }
            }).fail(function () {
                // 接口失败：保留入口图标，不渲染下拉（不打断壳启动）
                renderFallback(opt);
            });
        }
        return new message(option);
    }

    function renderFallback(opt) {
        if ($(`${opt.elem} .notice`).length) return;
        $(`${opt.elem}`).append(`<li class="layui-nav-item" lay-unselect="">
            <a href="#" class="notice layui-icon layui-icon-notice" data-i18n-title="message.unavailable" data-i18n-aria="message.unavailable" title="${escapeHtml(lang.t('message.unavailable'))}" aria-label="${escapeHtml(lang.t('message.unavailable'))}"></a></li>`);
    }

    function countUnread(data) {
        var unread = 0;
        data.forEach(function (group) {
            if (group && $.isArray(group.children)) {
                unread += group.children.filter(function (item) { return !item.read; }).length;
            } else if (group && !group.read) {
                unread += 1;
            }
        });
        return unread;
    }

    message.prototype.click = function (callback) {
        $("body").off("click.huiMessageCenter", "[notice-id]")
            .on("click.huiMessageCenter", "[notice-id]", function (event) {
                event.preventDefault();
                var id = $(this).attr("notice-id");
                var title = $(this).attr("notice-title");
                var context = $(this).attr("notice-context");
                var form = $(this).attr("notice-form");
                callback(id, title, context, form);
            })
        return this;
    }

    /**
     * message.json 为分组结构：data[] -> { id, title, children[] }
     * 按分组渲染：组名做分隔标题，子项可点击（notice-id 取子项 id）
     */
    function createHtml(option) {
        var ul = '<ul class="message-tab-ul">';
        $.each(option.data, function (i, group) {
            group = group || {};
            ul += '<li class="message-tab-group" lay-unselect>' +
                '<div class="message-tab-title"><span>' + escapeHtml(group.title) + '</span></div></li>';

            var children = group.children || [];
            if (!children.length) {
                ul += `<li class="message-tab-empty" lay-unselect><div class="message-tab-context"><span data-i18n="message.empty">${escapeHtml(lang.t('message.empty'))}</span></div></li>`;
            }
            $.each(children, function (j, item) {
                item = item || {};
                var avatar = item.avatar ? `<img class="message-tab-avatar" src="${escapeHtml(item.avatar)}" alt="" onerror="this.style.display='none'">` : '';
                ul += `<li notice-id="${escapeHtml(item.id)}" notice-title="${escapeHtml(item.title)}" notice-context="${escapeHtml(item.context)}" notice-form="${escapeHtml(item.form)}">
                    ${avatar}
                    <div class="message-tab-body">
                        <div class="message-tab-title">
                            <span>${escapeHtml(item.title)}</span>
                        </div>
                        <div class="message-tab-context">
                            <span>${escapeHtml(item.context)}</span>
                        </div>
                        <div class="message-tab-form">
                            <span>${escapeHtml(item.form)}</span>
                            <span>${escapeHtml(item.time)}</span>
                        </div>
                    </div>
                </li>`;
            });
        });
        ul += '</ul>';
        return ul;
    }

    exports(MOD_NAME, new message());
})