/* global Watermark */
layui.define(['jquery', 'element'], function(exports) {
    var DEFAULTS = {
        content: '',
        appendTo: 'body',
        width: 150,
        height: 20,
        rowSpacing: 60,
        colSpacing: 30,
        rotate: 15,
        opacity: 0.1,
        fontSize: 0.85,
        fontFamily: 'inherit'
    };

    /**
     * Measure the container size (visible + scrollable area)
     * @param {Watermark} watermark
     */
    var _measure = function (watermark) {
        var parent = watermark._parentEle;
        watermark._windowsWidth = Math.max(parent.scrollWidth, parent.clientWidth);
        watermark._windowsHeight = Math.max(parent.scrollHeight, parent.clientHeight);
    };

    /**
     * Create DOM of watermark's container
     * @param {Watermark} watermark
     */
    var _createContainer = function (watermark) {
        watermark._container = document.createElement('div');
        watermark._container.classList.add('cell-watermark-container');
        watermark._container.style.cssText = 'display: block; pointer-events: none;';
        watermark._container.setAttribute('aria-hidden', true);
        watermark._parentEle = document.querySelector(watermark.options.appendTo) || document.body;
        _measure(watermark);
        watermark._parentEle.appendChild(watermark._container);
    };

    /**
     * Create watermark's DOM
     * @param {Watermark} watermark
     * @param {Object} options
     */
    var _createWatermark = function (watermark, options) {
        _measure(watermark);

        var rows = parseInt(watermark._windowsHeight / (options.height + options.rowSpacing), 10) || 0;
        var cols = parseInt(watermark._windowsWidth / (options.width + options.colSpacing), 10) || 0;
        var offsetLeft = (watermark._windowsWidth - options.width * cols - options.colSpacing * (cols - 1)) / 2;
        var offsetTop = (watermark._windowsHeight - options.height * rows - options.rowSpacing * (rows - 1)) / 2;
        var watermarkBase = document.createElement('div');
        watermarkBase.classList.add('cell-watermark');
        watermarkBase.style.cssText =
            'transform: rotate(15deg); opacity: 0.1; font-size: 0.85rem; text-align: center;' +
            'position: absolute; user-select: none; word-break: break-all; overflow: hidden; z-index: 999999;';
        for (var row = 0; row < rows; row++) {
            var top = offsetTop + (options.rowSpacing + options.height) * row;
            var tempCols = cols;
            row % 2 !== 0 && tempCols++;
            for (var col = 0; col < tempCols; col++) {
                var left = offsetLeft + (options.colSpacing + options.width) * col;
                tempCols !== cols && (left -= (options.colSpacing + options.width) / 2);
                var watermarkEle = watermarkBase.cloneNode();
                watermarkEle.style.cssText += 'left: ' + left + 'px; top: ' + top + 'px; width: ' + options.width + 'px; height: ' + options.height + 'px';
                watermarkEle.style.transform = 'rotate(' + options.rotate + 'deg)';
                watermarkEle.style.opacity = options.opacity;
                watermarkEle.style.fontSize = options.fontSize + 'rem';
                watermarkEle.style.fontFamily = options.fontFamily;
                watermarkEle.innerHTML = options.content;
                watermark._container.appendChild(watermarkEle);
            }
        }
    };

    /**
     * Rerender watermark
     * @param {Watermark} watermark
     * @param {Object} options
     */
    var _render = function (watermark, options) {
        watermark._wmObserver.disconnect();
        watermark._container.innerHTML = '';
        _createWatermark(watermark, options);
        watermark._wmObserver.observe(watermark._container, {
            attributes: true,
            childList: true,
            characterData: true,
            subtree: true
        });
    };

    /**
     * Observe watermark and watermark's parentNode mutations
     * @param {Watermark} watermark
     */
    var _addObserve = function (watermark) {
        //Observe watermark element and its child element
        watermark._wmObserver = new MutationObserver(function () {
            _render(watermark, watermark.options);
        });
        watermark._wmObserver.observe(watermark._container, {
            attributes: true,
            childList: true,
            characterData: true,
            subtree: true
        });
        //Observe parent element, recreate if the element is deleted
        watermark._wmParentObserver = new MutationObserver(function () {
            if (!document.documentElement.contains(watermark._container)) {
                watermark._parentEle.appendChild(watermark._container);
            }
        });
        watermark._wmParentObserver.observe(watermark._container.parentNode, {
            childList: true,
            subtree: true
        });
    };

    /**
     * Window's resize listener
     * @param {Watermark} watermark
     */
    var _addResizeListener = function (watermark) {
        watermark._resizeHandler = function () {
            var oldWidth = watermark._windowsWidth;
            var oldHeight = watermark._windowsHeight;
            _measure(watermark);
            if (watermark._windowsHeight !== oldHeight || watermark._windowsWidth !== oldWidth) {
                _render(watermark, watermark.options);
            }
        };
        window.addEventListener('resize', watermark._resizeHandler);
    };

    /**
     * Watermark.
     * Create watermark for webpage and automatic adjust when windows resize.
     * @param {Object} options
     * @param {String} [options.content] watermark's text
     * @param {String} [options.appendTo='body'] parent of watermark's container
     * @param {Number} [options.width=150] watermark's width. unit: px
     * @param {Number} [options.height=20] watermark's height. unit: px
     * @param {Number} [options.rowSpacing=60] row spacing of watermarks. unit: px
     * @param {Number} [options.colSpacing=30] col spacing of watermarks. unit: px
     * @param {Number} [options.rotate=15] watermark's tangent angle. unit: deg
     * @param {Number} [options.opacity=0.1] watermark's transparency
     * @param {Number} [options.fontSize=0.85] watermark's fontSize. unit: rem
     * @param {Number} [options.fontFamily='inherit'] watermark's fontFamily.
     * @namespace Watermark
     * @class Watermark
     * @version 1.0.3
     * @author @Lruihao https://lruihao.cn
     */
    function Watermark(options) {
        var _proto = Watermark.prototype;
        this.options = Object.assign({}, DEFAULTS, options || {});
        _createContainer(this);
        _createWatermark(this, this.options);
        _addObserve(this);
        _addResizeListener(this);

        /**
         * Upload watermark's text content
         * @param {String} content watermark's text
         */
        _proto.upload = function (content) {
            if (!content) {
                return;
            }
            this._wmParentObserver.disconnect();
            this._wmObserver.disconnect();
            this.options.content = content;
            for (var watermark of this._container.querySelectorAll('.cell-watermark')) {
                watermark.innerHTML = content;
            }
            this._wmParentObserver.observe(this._container.parentNode, {
                childList: true,
                subtree: true
            });
            this._wmObserver.observe(this._container, {
                attributes: true,
                childList: true,
                characterData: true,
                subtree: true
            });
        };

        /**
         * Rerender watermark
         * @param {Object} options
         */
        _proto.render = function (options) {
            _render(this, Object.assign(this.options, options || {}));
        };

        /**
         * Force destroy watermark
         */
        _proto.destroy = function () {
            this._wmObserver.disconnect();
            this._wmParentObserver.disconnect();
            window.removeEventListener('resize', this._resizeHandler);
            if (this._container.parentNode) {
                this._container.parentNode.removeChild(this._container);
            }
        };
    }
    exports("watermark", Watermark);
})
