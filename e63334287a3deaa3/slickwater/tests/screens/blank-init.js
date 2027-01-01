// for tests/screens/blank.js: the canvas forgets each picture, as it does for a player (?test keeps it)
{ const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return was.call(this, k, o && 'preserveDrawingBuffer' in o ? Object.assign({}, o, { preserveDrawingBuffer: false }) : o); }; }
