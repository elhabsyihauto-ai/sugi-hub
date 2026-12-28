// Dipasang ke halaman Muse. Hanya mencatat rekaman yang dibuka Muse, supaya bisa dihentikan saat akunnya ditinggalkan. Tidak membuka jembatan apa pun.
const {webFrame} = require('electron');
if (location.origin === 'https://muse.ai') webFrame.executeJavaScript(`(function(){var m=navigator.mediaDevices;if(!m||window.__sugiMik)return;var a=[],g=m.getUserMedia.bind(m);
m.getUserMedia=function(c){return g(c).then(function(s){a.push(s);return s})};
window.__sugiMik=function(){a.forEach(function(s){s.getTracks().forEach(function(t){if(t.readyState==='live'){t.stop();t.dispatchEvent(new Event('ended'))}})});a=[]}})();0`);
