// jsdom 无图像解码和像素画布，这里只模拟编解码边界。实际像素另用 Chrome 检查。
const assert = require('node:assert/strict');
const tick = () => new Promise(setImmediate);
function photoFixture(w) {
    let root;
    const attach = w.Element.prototype.attachShadow;
    w.Element.prototype.attachShadow = function(opts) {
        const value = attach.call(this,opts);
        if (opts.mode === 'closed') root = value;
        return value;
    };
    const encoded = [];
    w.createImageBitmap = async () => ({width:3400, height:1700, close(){}});
    w.HTMLCanvasElement.prototype.getContext = function() {
        return {canvas:this, save(){}, restore(){}, setTransform(){}, translate(){}, rotate(){}, drawImage(){}};
    };
    w.HTMLCanvasElement.prototype.toBlob = function(done,type,quality) {
        encoded.push([this.width,this.height,type,quality]);
        done(new w.Blob(['edited'],{type}));
    };
    function find(selector) {return root?.querySelector(selector);}
    const finish = async()=>{
        await tick();
        const button=find('.photo-editor [data-action=accept]');
        assert.ok(button && !button.disabled);
        button.click();
        await tick();
    };
    return {find,finish,encoded};
}
module.exports = {photoFixture};
