layui.define(['jquery', 'element'],
    function (exports) {

        var $ = layui.jquery;
        var tools = new function () {

            /**
             * @since 防抖算法 
             * 
             * @param fn 要执行的方法
             * @param time 防抖时间参数
             */
            this.debounce = function (fn, time) {
                var timer = null
                return function () {
                    var context = this
                    var args = arguments
                    if (timer) {
                        clearTimeout(timer)
                    }
                    timer = setTimeout(function () {
                        fn.apply(context, args)
                    }, time)
                }
            }

            /**
             * HTML 转义（文本与属性通用），用于拼接菜单/消息等服务端数据
             */
            this.escapeHtml = function (value) {
                return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
                    return {
                        '&': '&amp;',
                        '<': '&lt;',
                        '>': '&gt;',
                        '"': '&quot;',
                        "'": '&#39;'
                    }[ch]
                })
            }

            // image 转 base64（支持带 query 的地址；跨域污染时退回原地址）
            this.imageToBase64 = function (img, type) {
                var width = img.naturalWidth || img.width;
                var height = img.naturalHeight || img.height;
                if (!width || !height) return img.src || '';
                var canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                canvas.getContext('2d').drawImage(img, 0, 0, width, height);
                var ext = String(type || img.src || '').split('?')[0].split('#')[0].split('.').pop().toLowerCase();
                if (ext === 'jpg') ext = 'jpeg';
                if (['png', 'jpeg', 'webp'].indexOf(ext) === -1) ext = 'png';
                try {
                    return canvas.toDataURL('image/' + ext);
                } catch (e) {
                    return img.src || '';
                }
            }
        };

        exports('tools', tools);
    })
