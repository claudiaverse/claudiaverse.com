(() => {
'use strict';
// Astra's Window · only text from the matched upload, and only after disclosure.
function createAstraWindow(eligible, readNote) {
  const make = (type, cls, text) => {
    const node = document.createElement(type);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const stamp = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  const timeUrl = (id, n) => 'https://www.youtube.com/watch?v=' + id + '&t=' + n + 's';

  function write(host, id, note) {
    const fragment = document.createDocumentFragment();
    const essay = !!note.sections;
    const box = host.closest('details.aw');
    box.classList.toggle('aw-essay',essay);
    fragment.append(make('div', 'aw-kind', note.source));
    const sampled = /sampled frames|muted samples/i.test(note.source);
    const who = 'Astra Bell is a fictional host. ';
    const how = sampled
      ? 'This AI-assisted reading uses selected pictures, not continuous playback.'
      : 'This reading was written with AI assistance.';
    const limit = note.draft ? ' The interpretation of the words uses a '+(note.draft==='patchy'?'partial ':'')+'machine transcript. It may contain mistakes.' : '';
    fragment.append(make('small','aw-credit aw-method',who+how+limit));
    if (note.heading) fragment.append(make('h4','aw-heading',note.heading));
    const prose = text => { if (text) for (const part of text.split('\n\n')) fragment.append(make('p','aw-copy',part)); };
    prose(note.body);
    prose(note.echo);
    if (Number.isInteger(note.frame)) {
      const moment = make('a','aw-pin','Watch from '+stamp(note.frame)+' ↗');
      moment.href=timeUrl(id,note.frame);
      moment.target='_blank'; moment.rel='noopener noreferrer';
      moment.setAttribute('aria-label','Watch this shot on YouTube from '+stamp(note.frame)+' in a new tab');
      fragment.append(moment);
    }
    if (note.cues?.length) {
      fragment.append(make('small','aw-credit','Time links open YouTube in a new tab. Pause here first to avoid overlapping audio.'));
      const rail = make('ol', 'aw-cues');
      for (const [n, copy] of note.cues) {
        const row = make('li','aw-cue'), jump = make('a', 'aw-time', stamp(n)+' ↗');
        jump.href = timeUrl(id, n);
        jump.target = '_blank';
        jump.rel = 'noopener noreferrer';
        jump.setAttribute('aria-label','Open the original on YouTube at '+stamp(n)+' in a new tab');
        const part = note.sections?.[n];
        if (part) row.append(make('h5','aw-part',part));
        if (essay) {
          const paragraphs = make('div','aw-line');
          for (const p of copy.split('\n\n')) paragraphs.append(make('p','',p));
          row.append(jump, paragraphs);
        } else row.append(jump, make('span','aw-line',copy));
        rail.append(row);
      }
      fragment.append(rail);
    }
    if (note.reading) {
      fragment.append(make('div','aw-kind aw-words','A second look at the words'));
      note.reading.forEach(prose);
    }
    if(note.pair){
      const a=make('a','aw-pin',note.pair[1]);
      a.href='/window/#'+note.pair[0];
      if(!host.closest('#reader')){a.target='_blank';a.rel='noopener noreferrer'}
      fragment.append(a);
    }
    const caveat = /transcript/i.test(note.source)
      ? 'A reading of a machine transcript. Words may be missing or misheard.'
      : 'The filmmaker may see it differently.';
    fragment.append(make('small','aw-credit',caveat));
    if (!host.closest('#reader, #aw-private-reader')) {
      const link = make('a','aw-pin','Read on a separate page ↗');
      link.href='https://claudiaverse.com/window/#'+id;
      link.target='_blank';link.rel='noopener noreferrer';
      fragment.append(link);
    }
    if (essay) {
      const close = make('button','aw-back','Close the reading ↑');
      close.type = 'button';
      close.onclick = () => {
        box.open = false;
        const head = box.querySelector('summary');
        head.focus({preventScroll:true});
        head.scrollIntoView({block:'center'});
      };
      fragment.append(close);
    }
    host.replaceChildren(fragment);
  }
  function create(id, title, existing) {
    if (!eligible.has(id)) return null;
    const box = existing || make('details','aw');
    box.dataset.aw = id;
    const head = make('summary','aw-head');
    const icon = make('span','aw-pane');
    icon.setAttribute('aria-hidden','true');
    head.append(icon, make('span', 'aw-name', id==='0mtHL3XjvOc'?'Astra’s Window · 24 moments':'Astra’s Window'), make('span','aw-badge','Spoiler'));
    if (title) head.setAttribute('aria-label','Astra’s Window · Spoiler for '+title);
    const body = make('div','aw-body');
    body.setAttribute('aria-live','polite');
    if (existing) existing.querySelector(':scope > summary')?.remove();
    box.prepend(head,body);
    let seq = 0;
    box.addEventListener('toggle', async () => {
      const lock = ++seq;
      if (!box.open) {
        body.replaceChildren();
        box.querySelectorAll('details[open]').forEach(el => el.open = false);
        return;
      }
      body.textContent = 'Opening the window…';
      const live = () => box.isConnected && box.open && seq === lock;
      try {
        const entry = await readNote(id);
        if (!entry) throw new Error('Missing entry');
        if (live()) write(body,id,entry);
      } catch {
        if (live()) body.textContent = 'This note couldn’t load. Close and reopen to try again.';
      }
    });
    return box;
  }

  function show(host, id, title) {
    if (!host || (host.dataset.awCurrent === id && host.childElementCount)) return;
    const disclosure = create(id, title);
    const focused = host.contains(document.activeElement);
    host.replaceChildren();
    host.hidden = !disclosure;
    host.dataset.awCurrent = disclosure ? id : '';
    if (disclosure) host.append(disclosure);
    if (focused && host.id === 'astra-now') {
      const control = disclosure?.querySelector('summary') || document.getElementById('channel');
      control?.focus({preventScroll:true});
      const status = document.getElementById('aw-change');
      if (status) status.textContent = disclosure ? 'Film changed. Notes available for '+title+'.' : 'The previous film’s notes have closed.';
    }
  }
  return {create, show};
}

const ids = new Set(["-7R0ycqnkW4","-8W5EjAJY4g","-IjF51wkub8","-Tq9lel8jFA","-pK8A5Q3mJk","-s0eMpGovOE","-wS4lHfqsbc","-wUXd5qFn7s","-ySXxj8bvR8","0Ld9o5GTl5c","0PjKPypJAo8","0VapJEBPx_I","0mtHL3XjvOc","0qYr-AmMyEw","0vkl6EVjLH4","0vu-aLWmJ8Y","1IqUmnq3mJ4","1LxhIJyIIgM","1RvDDqJUafA","1fPnBDiHyDI","1jkYt6h28lI","1kliA6TfNCk","1oEPRGE4S7w","1prB_GtLMfY","1thO_hVa8pk","1vpsaHaeNCc","2-pb2vzHpwk","2IJQRueWg_I","2K0Z1FPK6D4","2TJY2QKifAU","2aJUoKLFQeg","2i74XuwYRtA","2k_dPGAjvJo","2v03wcPFtdU","3EFpO4OjZq4","3FZ-xIgzNqM","3OuL9UABBJQ","3P4miYr9XkI","3Sn_bMhvDis","3TNpOD6bov8","3_WnUtMv0Q0","3d4iMVF0sKw","3qhul3QgoWo","40arJqi9Xvs","4d5mAk1SLdw","4xrt210kDos","5-GWNCU5XIM","53ygO9RbUOg","5AeyQVIGay0","5J0o_r7Fc_Q","5QbSPy3W9ng","5WjdhsrJ9x8","5g6sgOdR-r8","5i7Jmi4UWYk","5tD_e_YJfKs","6-gIDbeiDIM","695-TVCAHeY","6CiZ9rjaPsM","6FC-jLW_krI","6TCSXfpMN-E","6U_XQW7qHm8","6Vdgf9AR7EA","70_xOneZPmc","77YnCNNSr-Q","7MKdnh9oMFQ","7O_OwycsVIs","7QtpoTPVx1c","7UahDkrzm8k","7UhhuTNepU4","7YPSSblLgNI","7c-DHRLYs5o","7dQDFOtEKqE","7oxoCACaI2U","7vnwhMTsm5M","7y6fabhdXiI","7yARE37CoGk","86IzQeT51Mw","8B76sCci6sc","8OYp_TzPaE4","8PcDY2sDnWM","8TKi9Q-_ZlA","8dJlPnBRyYc","8j-hR4fJywU","8ouaOfonTjM","8vIMTMwqH0E","91-W2MWa_H0","91E34AO_XM8","98SZxsxEC7I","9OIH7skQsAM","9Qiz3S_1kA8","9TjMsi9ZaKM","9eWxpWKkhqc","9nmPk5v978Q","9w1lLphgrWY","9zmwDQ820rQ","ABDVSrdXVZY","ACuPtej52sQ","AKjFhtEwziU","AMw-npT9zic","Akk5tVNptww","AqAfHnb5EQg","AxBRaO-XXsU","B9106rtNCwg","BEwyI0U81qo","BQhbQM3XanY","BWQexxT5bSA","BfRImJVptW4","BqwuVeOW-rc","C9F8SOhStEU","CZhnuzmeLfU","CavEvR3wQXk","Cf7e6EE3jeg","CgVegF3hMns","Cop_w_asfHE","Cq8qO-NjYIg","CxhFcC1bMRc","CyDfZPS2Fjo","D-d88OzxbcU","D9MjWYizAsQ","DFd-rU3mBio","DNUKI2nPPl8","Da6Cvl3Rw7w","Dc_gBBqwXeY","DjgDm31Nk-8","DvlbWRWsG2Q","Dy47MqVO104","E1BORPKKUqE","E4dI3brezio","EUYi8F_gx9w","EXoP18t1tFI","EfPDIU-yGJo","EvmXbPVy1xg","Ewt487gT77o","Exr6G0qWF00","F8DhWeWu9Yw","F8IfnuNMDKU","F8Ssy1LwXmA","FOBLP2u5JS8","FOgqnjASnoY","FX5-yq5OPEQ","FfforGsXXKM","G7TDqNN8xlg","GUKdppdCULA","GVsgLuvZxvE","Gh_vABqOotU","GrfRZEa6hZ0","GukfMwnUTno","H0mMQpGozjs","H0sK1jMTCnE","HBpHLRP46sI","HCVQ6i75d_g","HCrCgDyjs4k","HJbi3k-Wn30","HOPCM6Rd91E","HP1nc4ttqos","HjwLwkeoOhE","HnAvGt5ZPAs","HnrMlylUrA0","Hp5b646QNtg","I0BvRR43khQ","I2xRyMMuPs4","IQQ_-3T9wgg","IZkIgcwyLiQ","IjlIsEiTY1I","J3K5YDYEEMc","J8HCG9lIsF8","JIa_zQeYtlc","JLEUSKq4cX4","JLQfUxufF14","JfYv-9tZ1YM","JoWrVO47-Xs","JsQRdUUICI0","JwP3wcAVXdY","KA4_tQ-OIMs","KBGoTUhLmns","KTgg4lqzu7c","KWYAr3Ik6bQ","Kb_kNpY-Vms","KvgUG06qiaU","L2_cKPV3x0w","L7ipxNqJhKc","L9PT8biqSsA","LALFNgiI27A","LHZanKHaiRA","LORxUTsdIVY","LQlMVAPjGEU","LRtjVvSKB5M","LUjmtJy2v_4","Lq05czpkKKE","LxUZH-Wbfvs","M81h8ynW49M","MDZZG7ZuYAQ","MG__120uBL8","Me2uSIB-bzA","MoCv-aUFJPg","MoMXWR9BegA","N-Q_YvXszco","N4JiKsYveMY","N6UTeRH5MFg","NSmW249AP4U","NUxFNCv-SFg","NfQD-Mkr2qQ","NrzbZaSMa_k","O3HNIXsoiCc","O6ewTGtnrkw","O75-62slhpU","O8fDLLopf5Y","ODPtx0y7a_U","OHCUhxi-h4Y","OYwigSM5PHk","OdzXnvBSSzw","OgQI_Of60Lc","Oq92eocJY28","OsGSt8TvM80","OtFZI6as5L4","OtrjLZYIouk","OuTvGtU8VcM","Ozh6biJ3Re4","P0x4JLSXtck","PA7_efm2LKI","PJ_quZRoO7w","PVg9kJftDHw","Prp3J_jaGGs","Pwni5G_rUkE","Q-2x9rYy3bk","Q-GGhqUHs_A","Q7UrWeCcmBc","QB0S0a5UP14","QBSDxgTA85Y","QEpV0gH9Lnc","QNJPu_iG7NM","QhiHMOSBqJs","QrYwaNhsGwE","R6kdgW4Dby4","R8piP2Rot8E","RFosHOuu5JM","RHnlUTo_uPU","RdJU-z0zwsU","RdesK4uJBM8","Re0ISStLWNY","Rknvw9Fqm1o","Rm4Gbm6a-dU","Rs9fEUvb3Xw","SDCghzmdzEE","SYk8n916pRE","Se_wq-V0JIw","SiqugjPkEEs","SjeZucw8hTE","SpaSjbRM8nQ","Sw2gZEP-1og","T79pm1jukP0","TI2uEx314Gw","TJ4uy9eBxgo","TKCwgIiXGKE","TMT3tTQcfMo","TfyWl5PPpd8","TnHzUz6uawY","TowWdbKhRqY","TqQYSiSCXdo","Trxg0pKJmvY","Ts6Zl_j68D0","TsuYgex8g7k","TtkxQV1a0h0","UDJ-oL6Te80","UGOUq4Ib4Bk","UOjZ87mZhAA","UZQNWfYwG50","U_JqWc3Zrww","UjksmNdu-cY","UkgjvK2SHIU","UsX2b67GpYE","V0wIWgJprv0","V33MEKjAvR4","VSOw7it0RTw","VWbaGQygcF4","VgJbhkyLp70","VwlcX5aRj2M","W-HTU4Inzbg","WDS6az7e0Ys","WIse-6z7QqU","Wfi04xgfQbE","WjEbpHY7-1g","Wjcj_hmVJzo","Wm4f7E57y3Q","Wpc7PZwvz7k","Wqi9hukPcC0","WyQbkjF_P74","WyxtGzfZrgE","X0lMcfhJ6LQ","X4TPMn6KCDk","XH4lCeJccJs","XIg0UkSbkyU","XQmCsB3MI8k","XWq-simOvvs","XYLuLW7Rcdw","XaKsL8A9c_I","XbVI2Szv1gU","XiNbLACXk5U","XlZm7wip73A","XnKEXB99Tcw","XrXEGncXcVo","Xxf-IWmCIcI","YE-7MsslP8c","YVu9UinljL0","YZGLA_F_UGw","YhuxTmOLbK8","Yil9JUyy23U","Yo6UcXn4_kM","YvnkIz9h87U","YyXGHYvFqlE","Z0rjzalRGEU","Z6_ENp_fO_Y","ZFl8nH7dLTQ","ZGw6ifjNNTo","ZMXJi32pcI8","ZQL_jhRu_Fs","Zd56gVAzfT0","ZhCYR6YC5MA","Zs5Iclnxsyw","ZyIs-O_Mp1Q","_5bZqr2l2Rc","_A7JkLjLMfc","_bRxGaDv1T0","_efLLmVcgH8","_m38WbRlzv0","_p9hQcXDBoI","_pvzSQ46EGw","a0kqTzlroKE","a79ijGIeU74","a7SWUhbG4P4","aLRmcVU2oWw","aWnG1Joe8zo","anIHEU6eLfE","ap5nfZBunUI","axu5LcHz8ig","b1lfun7NU8I","bDP0S9aYReE","bXZvhwhKZ1w","boVnBHjGBPY","bp7Mjoqcw9o","bqmIEasM0Gk","bzzf8rjqKW0","c-FZ_ciYUgs","cUJrkZYZCBA","cWfuMUWXxes","cZ0cHer5iWI","cjUjtc5Clyw","cjnLn1JCrwQ","cl67IgjJDiw","coWRPekk1Gs","d7gmZ0zeNU0","dCP3QYiVJjo","dLnYry6AR9U","ds4Kl_lX-GQ","e-SfvM4FtNA","e-qqA7CR_9g","e7MHObyR5ZY","eC9dqItps_4","eTArfoeeUcw","eU4LMw57-u0","evFhGA_p1Lw","f-1NBmtQEC0","f9eh11Jbfe8","fE_CEOH9Bvk","fFksWW7pyKw","fGOisJHCcrI","fQmOQWvkncA","fRc_Qs62vaw","fl4ibeHnCPI","fmV4e_zWnyI","fxH1rPwrzeQ","g5bI2a_0SmQ","gRpsgoQYbgA","g__xhI9nxvg","gd_kfWB7F2s","gxYjLaJ1UTk","h-DOWBqpqOo","h5K-Prc-Yjg","hN7D4Q1GEsQ","hZ-NQTkl2rE","hm1XwUfA3cg","hoX6Z9ryjwY","i1Vp-yp-ls4","i4YxQXwy-6s","i9avQPTz4_c","iEcY35crF1A","iGO49V_B9xU","iHR6JcSIcOI","iTEF-pt37Qc","iTlr3H70dkI","ia5JMQQ9NZo","ibGKJknrd1s","ihCAnCF55Xg","isUMOjjnaMs","iwud9dpL8k4","j0rkJ_KJkZQ","jLXW6iHOIxQ","jLmnzAfhUwk","jScso_Zhw-o","j_5cdwIFM4U","k-sHJXL3m1k","k81Y217Zpxg","kE78O2iHG-Y","kGJKyv1q49g","kN4waCh4u3s","kRRqpuBpIPk","khEoMchxiGI","kkwXVExCjg4","kqFuh5NIvEk","kqX1u7MDRsU","l2DSAGSEZ2g","l8ULRIaOJes","lEe_pegEfoY","lFjH_sFH9kU","lG3IEfuZMHc","lR0sgDD3ZW8","lRJ4uYhn0lk","lWqHkOL1FFc","lY-j18Gk6Bk","lx3ET1-Vjeo","lxLgcX9W9b8","mCgoA_IBCRA","mR1LeoaJZ28","mTrRoJYQk4Y","mc7e4HghJVU","mkPVbufgtOw","n0HMtzqsB7k","n0UNHqKzozs","n2pmXqT07M4","n4ppoDqvzy4","nB66PnWI-iI","nJdeEGq1_zQ","nMNVZ1lGkIU","nPNN4Lmp6gM","nVhi0w-bkTI","nj_ytbQ5efQ","nkxvr-vo1l0","nsf9hIfNr5k","ntOQGA3jKI8","o0inQsWm8dw","o24qxJZCgrk","o5masH7cv4w","oBE-lhubQ2k","oJXGU2zL3lM","oPjnCzOc7Sw","oTPHjMfZU9Q","oV8q0WG9J0w","oVKY-BhQkRc","oZVALzWhlcU","oa1_xQul3b8","oc8m7ZqAJBA","osg21WZ9OV4","p2k6o-PPItg","pNHsQAVJ6CQ","pUlvKVrhF6M","pXFR1Gf_OlI","peCHJBtkeKU","pgT4HOFJiqM","pthi8121j7w","q-7lMHvHUVU","qAg8BWVr0-Q","qCXFqJh5n6I","qCcLkmCiyQA","qI9PAnZOQ0k","qOwh_Ps2lxA","q_W-SvDZkUY","qmCXtjuJ6OI","qqNTC3aj_Ms","qwebpRoS2FE","r-qFBWvSnDU","r6RaFf0VEYY","r8Ax6koMA5Y","rBJy8hjURgo","rHfjbahhjAI","rNbn_Q08xlM","rNidoH6Djzs","rSuWpm_utxY","rgBidLlQ7ew","rjcJvfAXnY0","rl9vapPsJ20","s8Fh_LgNX3A","sARpL-E9ahU","sC6aYb_IgvM","sKitjB3-qRw","sMxhmqWs_wg","sPvb-39mSdY","sjo69o8zjb4","syhEbK99TSc","t7PUfbVxv2g","tFp5zhNbfbk","tMUW2UDl-40","tNc8uYy1aVM","tfWEFBvogug","tg1AH8xOmII","tjLP0Xj90uc","tjM7mpOSG-M","tm36KEKwuSQ","toA9k5KTBMk","tx1cC1-6Avk","u2ycYUrrpA0","uCmmKObvbo8","uDDqf9PyBZA","uI_y2JZZRfs","uYE_PBxbx9w","unCvDGRvFUo","unr6CMIZpWU","uqlYHo0n1wc","v2UVLr_Lj2k","v6en1a7qxSY","vClVqp6PZeE","vDTXCEQPj1U","vFYQjSRzzX8","vUiNjNbfmZE","vVQ9cRMWQxc","vZaOvJ5iC_Q","vl1OEbharXY","vnzr37Ze31g","w77YcxU3Uw0","wGRlYFjb1Ts","wOWQZjPeIeo","wQw8bnv8XU8","wU9l4ljeC8A","wXwqdnx3jXs","wYETX8Tl87I","waJkh8FsRT8","wblV6eIgAYg","wkbSwRtEZ9I","wpOv9mfuhmY","x1CWvM8xUAY","xBe5xN5Kc8Q","xE7--ZszSzI","xKszs92OPXw","xcZ8p49bY4Y","xsjdHQ80FuI","y5mkdjG9xtA","y6RcLM7C-ak","yCQTYUySMNY","yGY5h_QvLeY","yRHejoYnAMw","yRKQIFE9LCQ","yZqNt0B5Wk0","ybPoZDRx8e0","ydVKpQE-zr0","yghySChQkdk","yk4W8vYpKok","ykxm2t5cmIQ","yn5iB74vIFg","ypQcq3kSxT8","yyszrnhW7FA","z-_S8ftF450","z4aDEsGOTms","z7zQx_8rtuw","zJ0nlBScRr4","zODR8AwHT-s","zONGVaONKe8","zbLfenysz80","zhAqo-h2BDI","zt9WQLd4Ris","zvF1t0eRDas"]);
const data = new URL('astra-window.json?v=877875f43ef2', document.currentScript.src);
let request;
const api = createAstraWindow(ids, async id => {
  if (!request) request = fetch(data, { credentials:'omit' })
    .then(r => { if (!r.ok) throw new Error('Notes unavailable'); return r.json(); })
    .catch(err => { request = null; throw err; });
  const batch = await request;
  return Object.hasOwn(batch,id) ? batch[id] : null;
});
window.AstraWindow = api;
function sourceId(link) {
  if (!link) return '';
  const url = new URL(link.href);
  if (!['https:', 'http:'].includes(url.protocol)) return '';
  if (url.hostname === 'youtu.be') return url.pathname.slice(1);
  if (['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname))
    return url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/shorts\/([\w-]{11})/)?.[1];
  return '';
}
function enhance(root = document) {
  const used = new Set();
  for (const row of root.querySelectorAll('article.v2-film,#filmindex .ftitle,article.a-item')) {
    const link = row.querySelector('.v2-film-id h4 a[href],a[id^="v-"][href],h3 a[href]');
    const id = sourceId(link);
    if (!ids.has(id)) continue;
    const old = row.querySelector(':scope > .aw');
    const box = api.create(id,link.textContent.trim(),old);
    if (!old) {
      const traits = row.querySelector(':scope > .traits');
      if (traits) box.append(traits);
      row.append(box);
    }
    used.add(id);
  }
  // Prefer a film row to a citation, even when the citation appears first.
  const citations = new Map();
  for (const link of root.querySelectorAll('main li a[href], main dd a[href], main .v2-src a[href], main a.qsrc[href]')) {
    const id = sourceId(link);
    if (!ids.has(id) || used.has(id) || link.closest('article.v2-film')) continue;
    const section = link.closest('.maker-words');
    if (section && link.closest('.v2-src')) {
      if (!citations.has(id)) citations.set(id, {section, title:link.textContent.trim()});
      continue;
    }
    if (link.closest('.qsrc,.q,.quotes,.v2-words,blockquote,.maker-words,.ba')) continue;
    const holder = link.closest('li,dd');
    if (!holder || holder.querySelector('.q,.qsrc')) continue;
    holder.append(api.create(id,link.textContent.trim()));
    used.add(id);
  }
  // Keep a maker's words together. Label each separate reading by its film.
  const groups = new Map();
  for (const [id, {section, title}] of citations) {
    if (used.has(id)) continue;
    if (!groups.has(section)) {
      const group = section.ownerDocument.createElement('section');
      group.className = 'sheet-block aw-related';
      group.setAttribute('aria-label','Astra Bell’s film notes');
      section.after(group);
      groups.set(section,group);
    }
    const box = api.create(id,title);
    const caption = section.ownerDocument.createElement('span');
    caption.className = 'aw-title';
    caption.textContent = title;
    box.querySelector('summary').append(caption);
    groups.get(section).append(box);
    used.add(id);
  }
}
enhance();
window.addEventListener('pagehide', () => {
  for (const box of document.querySelectorAll('details.aw[open]')) box.open = false;
});

})();
