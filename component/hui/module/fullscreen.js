layui.define(['jquery', 'element'],
    function (exports) {

        var $ = layui.jquery;
        var fullScreen = new function () {

            this.func = null;

            this.onFullchange = function (func) {
                this.func = func;
                var evts = ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'];
                for (var i = 0; i < evts.length && func; i++) {
                    window.addEventListener(evts[i], this.func);
                }
            }

            // 浏览器拒绝全屏（非用户手势 / iframe 权限）时返回 rejected Promise，这里静默处理避免控制台噪音
            function ignoreRejection(promise) {
                if (promise && typeof promise.catch === 'function') {
                    promise.catch(function () { });
                }
            }

            this.fullScreen = function (dom) {
                var defer = $.Deferred();
                var docElm = dom && document.querySelector(dom) || document.documentElement;
                try {
                    if (docElm.requestFullscreen) {
                        ignoreRejection(docElm.requestFullscreen());
                    } else if (docElm.mozRequestFullScreen) {
                        docElm.mozRequestFullScreen();
                    } else if (docElm.webkitRequestFullScreen) {
                        docElm.webkitRequestFullScreen();
                    } else if (docElm.msRequestFullscreen) {
                        docElm.msRequestFullscreen();
                    } else {
                        defer.reject(new Error('Fullscreen API is not supported'));
                        return defer.promise();
                    }
                    defer.resolve(true);
                } catch (e) {
                    defer.reject(e);
                }
                return defer.promise();
            }

            this.fullClose = function () {
                var defer = $.Deferred();
                try {
                    if (this.isFullscreen()) {
                        if (document.exitFullscreen) {
                            ignoreRejection(document.exitFullscreen());
                        } else if (document.mozCancelFullScreen) {
                            document.mozCancelFullScreen();
                        } else if (document.webkitCancelFullScreen) {
                            document.webkitCancelFullScreen();
                        } else if (document.msExitFullscreen) {
                            document.msExitFullscreen();
                        }
                    }
                    defer.resolve(true);
                } catch (e) {
                    defer.reject(e);
                }
                return defer.promise();
            }

            this.isFullscreen = function () {
                return document.fullscreenElement ||
                    document.msFullscreenElement ||
                    document.mozFullScreenElement ||
                    document.webkitFullscreenElement || false;
            }
        };

        exports('fullscreen', fullScreen);
    })
