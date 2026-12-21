// 编辑器演示用的离线截图，不包含任何真实帖子或用户资料。
function drawSamplePost(w=1600,h=900) {
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const g=canvas.getContext('2d');
    g.scale(w/960,h/540);
    g.fillStyle='#f0f4ff';g.fillRect(0,0,960,540);
    g.fillStyle='#1e2b52';g.fillRect(0,0,960,84);
    g.fillStyle='#fff';g.font='bold 26px system-ui';g.fillText('星空放映室',40,53);
    g.font='18px system-ui';g.fillStyle='#c6ceea';g.fillText('讨论区      /      追番小组',238,51);
    g.fillStyle='#fff';g.beginPath();g.roundRect(32,112,896,394,18);g.fill();
    g.fillStyle='#556dd4';g.beginPath();g.arc(90,174,33,0,2*Math.PI);g.fill();
    g.fillStyle='#fff';g.font='bold 28px system-ui';g.fillText('星',76,184);
    g.fillStyle='#272f4e';g.font='bold 24px system-ui';g.fillText('星屑收集员',145,169);
    g.fillStyle='#647395';g.font='18px system-ui';g.fillText('stardust@example.test  ·  21:48',145,200);
    g.fillStyle='#1c2744';g.font='bold 29px system-ui';g.fillText('这一幕的光影，值得再看一遍。',66,263);
    const sky=g.createLinearGradient(0,293,0,470);
    sky.addColorStop(0,'#263b7c');sky.addColorStop(.6,'#7766b2');sky.addColorStop(1,'#ffbb94');
    g.fillStyle=sky;g.beginPath();g.roundRect(66,293,828,180,12);g.fill();
    g.fillStyle='#fff4c3';g.beginPath();g.arc(690,367,32,0,Math.PI*2);g.fill();
    for(let i=0;i<95;i++)g.fillRect(76+i*73%800,302+(i*i*7)%126,i%3+1,1.5);
    g.fillStyle='#29315b';g.beginPath();g.moveTo(68,469);
    for(let x=70;x<888;x+=18)g.lineTo(x,433+15*Math.sin(x/39)+12*Math.cos(x/17));
    g.lineTo(888,469);g.closePath();g.fill();
    g.clearRect(0,0,12,12);
    return canvas;
}
module.exports = {drawSamplePost};
