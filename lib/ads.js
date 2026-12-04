// Kurt's Google Ads account (conversion action sent Dec 4, 2026). The tag rides on
// the same gtag.js as GA4; the conversion fires on /thank-you after a real submit.
export const ADS = 'AW-18210213494';
export const ADS_QUOTE = 'AW-18210213494/qQU7CNiauLgcEPacp-tD';

// The body of the script that fires the Ads conversion once per quote. site.js
// sends the visitor to /thank-you with ?q=<id> only after the form service
// accepted the request; the id is the transaction_id, so Google counts it once,
// and the session flag stops a reload from sending it again.
export const conversionJs = `(function(){try{var t=new URLSearchParams(location.search).get('q');if(!t||!/^q-[a-z0-9-]{6,40}$/.test(t))return;var k='tccyg_conv_'+t;try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1');}catch(e){}gtag('event','conversion',{'send_to':'${ADS_QUOTE}','transaction_id':t});}catch(e){}})();`;
