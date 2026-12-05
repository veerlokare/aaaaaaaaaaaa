/**
 * ReturnIt — Photo helper (browser only, no state access).
 *
 * LFPhoto.compress(file) -> Promise<string>  a JPEG data URL under the size cap.
 * Redrawing on a canvas drops EXIF data (location, camera) from the original photo.
 * Rejects with Error whose .message is a student-friendly sentence.
 */
(function (global) {
  'use strict';

  var TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  function limits() {
    return (global.APP_CONFIG && global.APP_CONFIG.limits) || {};
  }

  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = global.URL && global.URL.createObjectURL ? global.URL.createObjectURL(file) : null;
      if (!url) {
        reject(new Error('This browser cannot read photos.'));
        return;
      }
      var img = new Image();
      img.onload = function () {
        global.URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        global.URL.revokeObjectURL(url);
        reject(new Error('Please choose a JPG, PNG or WebP image.'));
      };
      img.src = url;
    });
  }

  function draw(img, side) {
    var w = img.naturalWidth || img.width;
    var h = img.naturalHeight || img.height;
    var scale = Math.min(1, side / Math.max(w, h));
    var cw = Math.max(1, Math.round(w * scale));
    var ch = Math.max(1, Math.round(h * scale));
    var canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
    return canvas;
  }

  function compress(file) {
    var lim = limits();
    var maxBytes = lim.photoMaxBytes || 5 * 1024 * 1024;
    var maxChars = lim.photoMaxChars || 150000;
    var side = lim.photoMaxSide || 800;

    if (!file || TYPES.indexOf(file.type) === -1) {
      return Promise.reject(new Error('Please choose a JPG, PNG or WebP image.'));
    }
    if (file.size > maxBytes) {
      return Promise.reject(new Error('That photo is over 5 MB. Choose a smaller one.'));
    }

    return loadImage(file).then(function (img) {
      var quality = 0.7;
      var currentSide = side;
      for (var attempt = 0; attempt < 8; attempt++) {
        var url = draw(img, currentSide).toDataURL('image/jpeg', quality);
        if (url.length <= maxChars) return url;
        if (quality > 0.45) quality -= 0.1;
        else currentSide = Math.round(currentSide * 0.8);
      }
      throw new Error('That photo is too detailed. Try a different one.');
    });
  }

  global.LFPhoto = { compress: compress };
})(window);
