layui.define(['jquery', 'element'], function(exports) {
	"use strict";

	var MOD_NAME = 'count',
		$ = layui.jquery,
		element = layui.element;

	var count = new function() {

		this.up = function(targetEle, options) {

			options = options || {};

			var $this = document.getElementById(targetEle);
			if (!$this) return;

			var time = Number(options.time) > 0 ? Number(options.time) : 2000,
				finalNum = Number(options.num) || 0,
				regulator = Number(options.regulator) > 0 ? Number(options.regulator) : 30,
				bit = options.bit != null ? Number(options.bit) : 0,
				step = finalNum / (time / regulator),
				count = 0.00,
				initial = 0;

			var timer = setInterval(function() {
				count = count + step;
				if (count >= finalNum) {
					clearInterval(timer);
					count = finalNum;
				}
				var t = count.toFixed(bit);
				if (t == initial) return;
				initial = t;
				$this.innerHTML = initial;
			}, regulator);
			return timer;
		}

	}
	exports(MOD_NAME, count);
});