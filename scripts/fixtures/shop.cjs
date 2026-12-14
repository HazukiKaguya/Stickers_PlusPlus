'use strict';
// 独立的浏览器测试素材。封面、示例贴纸和商店数据全部由本地生成。
const names = ['糯米兔的日常', '橘子汽水', '晴天娃娃', '蜂蜜小熊', '青团团', '海盐喵', '布丁啾', '柠檬星球', '紫薯精灵', '柴犬饼干', '蜜桃兔', '蓝莓云', '抹茶小熊', '芝麻团子', '小鸡下班啦', '星星午睡', '草莓猫', '牛奶汪', '薄荷兔', '棉花糖'];
const shapes = [
    'M24 46C7 5 30-3 43 36Q50 34 57 36C70-3 93 5 76 46Q91 55 86 74C81 97 19 97 14 74Q9 55 24 46Z',
    'M15 50Q11 20 19 16Q24 11 39 31Q50 29 61 31Q76 11 81 16Q89 20 85 50C104 101-4 101 15 50Z',
    'M24 84C-1 83 1 50 19 49C16 34 27 24 39 27C51 7 77 18 77 39C101 41 99 79 81 82Q56 92 24 84Z',
    'M17 43C-4 24 24 6 34 28Q50 22 66 28C76 6 104 24 83 43C110 103-10 103 17 43Z',
    'M10 65Q15 36 44 30Q41 24 43 19Q50 24 51 31C88 26 104 76 78 84C48 94 2 87 10 65Z',
    'M12 50L27 41Q30 27 49 25C55 7 69 15 57 26C82 27 94 66 80 80C66 93 23 94 15 76Q7 63 12 50Z',
    'M36 36Q48-5 62 35C106 25 103 49 76 60Q96 106 50 77Q10 108 22 62Q-11 32 36 36Z',
    'M24 38C11 27-2 67 10 70Q14 73 20 68C19 96 81 96 80 68Q86 73 90 70C102 67 89 27 76 38C61 21 39 21 24 38Z'
];
function graphic(id, face = 0) {
    const index = (id - 1) % names.length;
    const shape = [0,1,2,3,4,1,5,6,4,7,0,2,3,4,5,6,1,7,0,2][index];
    const color = ['#fffdfb','#ffb356','#fffcf1','#cc9068','#a2d68e','#9dc6eb','#ffd75a','#fff19a','#c4a4f3','#f2b36a','#ffb6c2','#8ccfff','#c0d981','#9b97b2','#ffe872','#f9bb63','#ffadb9','#fff9e8','#95e1cb','#fffdfb'][index];
    const eyes = ['<path d="M35 54v4M65 54v4"/>','<path d="M30 57q5-9 10 0M60 57q5-9 10 0"/>','<path d="M31 52l8 5-8 4M69 52l-8 5 8 4"/>','<path d="M35 54v4M60 57l8-3"/>'];
    const mouth = ['<path d="M43 63q4 6 7 0q3 6 7 0"/>','<path fill="#f6898d" d="M44 62h12q-6 16-12 0Z"/>','<path d="M45 66q5-5 10 0"/>','<path d="M45 63q5 6 10 0"/>'];
    const n = (face || index), shift = [6,3,1,0,5,0,-3,3][shape];
    const accents = ['<path stroke="#fcaab7" stroke-width="5" d="M27 22l5 13M73 22l-5 13"/>','<path d="M43 33l1 6m6-7v8m7-7-1 6" stroke="#8a4b38" opacity=".5"/>','<path d="M31 86l-3 7m20-6-3 7m21-7-3 7" stroke="#5cb6e4"/>','<ellipse cx="50" cy="64" rx="13" ry="10" fill="#fff0cc" stroke="none"/>','<path fill="#86bf63" d="M46 28q-16 0-16-15 14-1 16 15 3-19 19-18-4 18-19 18Z"/>','<path fill="#ff9653" d="M43 61l7-4 7 4-7 5Z"/>','','<path fill="#fff8e9" stroke="none" d="M24 71q28-25 52 0-18 26-52 0"/>'];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="3.2" stroke="#513953">' +
        '<path d="'+shapes[shape]+'" stroke="white" stroke-width="10"/><path d="'+shapes[shape]+'" fill="'+color+'"/>'+accents[shape]+
        '<g transform="translate(0 '+shift+')"><g stroke="none" fill="#ff8188" opacity=".62"><ellipse cx="25" cy="63" rx="6" ry="3.6"/><ellipse cx="75" cy="63" rx="6" ry="3.6"/></g><g stroke-width="5">'+eyes[n%4]+'</g>'+(shape === 5 ? '' : mouth[(n+Math.floor(n/3))%4])+'</g></g></svg>';
}
function pack(id) {
    const title = names[(id-1) % names.length] + (id > 20 ? ' '+id : '');
    return { id, name: '_Pack'+id, title, desc: title + '，用小表情记录每一天。',
        cover: 'https://images.example/'+id+'/0.png', numstart: [1], numend: [25 + id*13 % 38],
        url1: ['https://images.example/'+id+'/'], url2: ['.png'] };
}
function catalog(page = 1, total = 94) {
    const items = Array.from({ length: Math.max(0, Math.min(20, total-20*(page-1))) }, (_, i) => {
        const group = pack((page-1)*20+i+1);
        return { id: group.id, title: group.title, content: JSON.stringify(group) };
    });
    return { ret: 200, data: { page: String(page), total, items } };
}
module.exports = { graphic, pack, catalog };
