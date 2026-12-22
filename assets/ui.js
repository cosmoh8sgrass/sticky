// Shared by every Sticky page: light or dark, the links between pages, and the squares in the background.
(function () {
  var params = new URLSearchParams(location.search);
  var asked = params.get("theme");
  var theme = asked === "light" || asked === "dark" ? asked : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = theme;

  // Clouds, made of the same small squares as a QR code. Smooth noise is cut
  // into four blues with an ordered 4 by 4 pattern. The seed is fixed, so the
  // sky looks the same on every load. It is decoration and shows no data.
  var ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function hash(x, y, seed) {
    var n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y, seed) {
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    var ease = function (t) { return t * t * (3 - 2 * t); };
    var mix = function (a, b, t) { return a + (b - a) * t; };
    return mix(mix(hash(x0, y0, seed), hash(x0 + 1, y0, seed), ease(fx)), mix(hash(x0, y0 + 1, seed), hash(x0 + 1, y0 + 1, seed), ease(fx)), ease(fy));
  }
  function rgb(name) {
    var hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return [1, 3, 5].map(function (at) { return parseInt(hex.slice(at, at + 2), 16); });
  }
  function draw(canvas) {
    var size = Number(canvas.dataset.cell || 4);
    var seed = Number(canvas.dataset.seed || 7);
    var rise = Number(canvas.dataset.rise || 0.5);
    var w = Math.ceil(canvas.clientWidth / size), h = Math.ceil(canvas.clientHeight / size);
    if (!w || !h || (canvas.width === w && canvas.height === h)) return;
    canvas.width = w;
    canvas.height = h;
    var colours = ["--field", "--field-1", "--field-2", "--field-3"].map(rgb);
    var context = canvas.getContext("2d");
    var image = context.createImageData(w, h);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var cloud = noise(x / 46, y / 19, seed) * 0.62 + noise(x / 17, y / 8, seed + 1) * 0.28 + noise(x / 6, y / 4, seed + 2) * 0.1;
        // Thicker towards the bottom, like looking out over clouds.
        var level = Math.max(0, (cloud - 0.5) * 5.2 + (y / h) * rise * 2.4 - 0.25);
        var step = Math.min(3, Math.floor(level + (ORDER[(y % 4) * 4 + (x % 4)] + 0.5) / 16));
        var colour = colours[step], at = (y * w + x) * 4;
        image.data[at] = colour[0]; image.data[at + 1] = colour[1]; image.data[at + 2] = colour[2]; image.data[at + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  }
  window.stickyField = draw;
  window.stickyIcon = function (name, className) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "i" + (className ? " " + className : ""));
    svg.setAttribute("aria-hidden", "true");
    var use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "/sticky/assets/icons.svg#" + name);
    svg.appendChild(use);
    return svg;
  };

  addEventListener("DOMContentLoaded", function () {
    var keep = new URLSearchParams();
    if (params.get("t")) keep.set("t", params.get("t"));
    if (asked) keep.set("theme", asked);
    document.querySelectorAll("[data-page]").forEach(function (link) { link[link.tagName === "IMG" ? "src" : "href"] = link.dataset.page + "?" + keep + (link.dataset.with ? "&" + link.dataset.with : ""); });
    var canvases = document.querySelectorAll("canvas.field");
    canvases.forEach(function (canvas) {
      draw(canvas);
      new ResizeObserver(function () { draw(canvas); }).observe(canvas);
    });
  });
})();
