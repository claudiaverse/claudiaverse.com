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
    if(id==='rjikMGZupo0')fragment.append(make('strong','aw-copy','Rapid flashing lights, especially at 4:16.'));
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
  return {create, show, has:id => eligible.has(id)};
}

const ids = new Set(["AcqZ_1rzoEU","-7R0ycqnkW4","-8W5EjAJY4g","-E7i-2tk9xs","-IjF51wkub8","-TI0AGibvf4","-TcneLhwJ7w","-Tq9lel8jFA","-pK8A5Q3mJk","-s0eMpGovOE","-uibqvwdrz8","-wS4lHfqsbc","-wUXd5qFn7s","-x74xqvTN2M","-ySXxj8bvR8","-zZUJ5zYBvg","07NrD91JV9o","0Ld9o5GTl5c","0PAXoQabejk","0PjKPypJAo8","0VapJEBPx_I","0cMU33cGF20","0mtHL3XjvOc","0qYr-AmMyEw","0uGLspMGg58","0vkl6EVjLH4","0vu-aLWmJ8Y","169C8NeXoMs","1GCWFQf3lFk","1IqUmnq3mJ4","1LxhIJyIIgM","1QAbfojyn3s","1QFg2uzhIUQ","1RAny_Wudb4","1RvDDqJUafA","1cTknFK0AsM","1fPnBDiHyDI","1j9vOUsuy2w","1jkYt6h28lI","1kliA6TfNCk","1l3FqCqnn14","1oEPRGE4S7w","1prB_GtLMfY","1thO_hVa8pk","1vpsaHaeNCc","2-pb2vzHpwk","23vV3qJ9YRw","24tIgWR7pGI","28yE1juZG0A","2BxMgNDWOqo","2IJQRueWg_I","2K0Z1FPK6D4","2MDlEZMIBPM","2NbCuO-8o48","2Q0nMVlBiI0","2TJY2QKifAU","2aJUoKLFQeg","2i74XuwYRtA","2k_dPGAjvJo","2n2b_j8cyCY","2v03wcPFtdU","2zN9MjUSNlk","2zmVA9vK_V0","348Jx4hfLmU","39XPKkW3m5s","3EFpO4OjZq4","3FZ-xIgzNqM","3OuL9UABBJQ","3P4miYr9XkI","3Si-xYA2VMk","3Sn_bMhvDis","3TNpOD6bov8","3_WnUtMv0Q0","3d4iMVF0sKw","3dyxYMHcmoE","3qhul3QgoWo","4-JgXcWAhQs","40arJqi9Xvs","4I2U5_vkpY0","4OniQrBIXvc","4S2nKJnth9w","4d5mAk1SLdw","4gsmmg3MSFk","4rNrjXwl9jo","4wG74j7dBpo","4xrt210kDos","5-GWNCU5XIM","53ygO9RbUOg","56_qriu3kWw","5AeyQVIGay0","5J0o_r7Fc_Q","5LNn182K9xU","5QbSPy3W9ng","5RJboZxLpX8","5WjdhsrJ9x8","5g6sgOdR-r8","5i7Jmi4UWYk","5tD_e_YJfKs","6-gIDbeiDIM","695-TVCAHeY","6CiZ9rjaPsM","6FC-jLW_krI","6TCSXfpMN-E","6UDn_VvelXM","6U_XQW7qHm8","6Vdgf9AR7EA","6W0Ch2U6u-o","70_xOneZPmc","77YnCNNSr-Q","7M6zK6YZAxk","7MKdnh9oMFQ","7O_OwycsVIs","7Q1Tn6C_H_g","7QtpoTPVx1c","7SwKcsDlHqw","7UahDkrzm8k","7UhhuTNepU4","7UtqVKTYmZ8","7X67dFoQVHo","7YPSSblLgNI","7c-DHRLYs5o","7dQDFOtEKqE","7kKM00Bj59c","7oxoCACaI2U","7vnwhMTsm5M","7xOe9ALd8UM","7y6fabhdXiI","7yARE37CoGk","85kPHNJHv-w","86IzQeT51Mw","8B76sCci6sc","8OYp_TzPaE4","8PcDY2sDnWM","8TKi9Q-_ZlA","8dJlPnBRyYc","8gs0OMkF1Xo","8j-hR4fJywU","8ouaOfonTjM","8uM064HuGcc","8vIMTMwqH0E","8zzmnpfDiXI","91-W2MWa_H0","91E34AO_XM8","95cjoltvj58","98SZxsxEC7I","9BT0AWTCxWM","9OIH7skQsAM","9Qiz3S_1kA8","9TjMsi9ZaKM","9Z1nVsa6EEQ","9ZOPyH7i_Ic","9eWxpWKkhqc","9nmPk5v978Q","9w1lLphgrWY","9yMPpsDM6Gc","9zmwDQ820rQ","A3SSFg8vRmo","A6uvHWw7sBQ","ABDVSrdXVZY","ACuPtej52sQ","ADOBhRttdoA","AF1EoxJ4YOo","AJo4BxRo0oQ","AKjFhtEwziU","AMw-npT9zic","AOFxUzRrKJU","AS-kHf4oIGc","ASnundy69b0","AV9wI_ukw9o","A_IarYHKxVU","Akk5tVNptww","AnrLXzQcdWM","AoNnbz237E0","AqAfHnb5EQg","AtkO_xWTcnw","AxBRaO-XXsU","AyCu6PGH4w0","AyGB0gGdOMo","B0tbj_SBgEc","B2vGTlL5csg","B3-UwHGTg0I","B39fgCPW1SQ","B5Bh85B3nGk","B9106rtNCwg","BEwyI0U81qo","BO2gp6hb55w","BP0tTSoaBb8","BQhbQM3XanY","BWQexxT5bSA","BeMDaSp8rss","BfRImJVptW4","Bn2Np2PQidk","BqwuVeOW-rc","BuoZUM4UUXA","C27-FPqCViU","C3rWM0Jwxh4","C9F8SOhStEU","CBqPJgkP0to","CERjTCD58IM","CL6SK3igM7o","CMsYky1D7xo","CZhnuzmeLfU","CavEvR3wQXk","Cd_G-fROao4","Cf7e6EE3jeg","CgVegF3hMns","Cop_w_asfHE","Cq8qO-NjYIg","CxLqIAsWTDQ","CxhFcC1bMRc","CyDfZPS2Fjo","D-VaEIHanQA","D-d88OzxbcU","D73qXh8zdms","D9MjWYizAsQ","DFd-rU3mBio","DHAEO1U1NUU","DHf6ov1LG9I","DMfY-ZJdcFU","DNUKI2nPPl8","D_jtqC4w4uE","Da6Cvl3Rw7w","DaF9CdjK6Tg","Dc_gBBqwXeY","DjgDm31Nk-8","DvlbWRWsG2Q","Dy47MqVO104","E1BORPKKUqE","E4BpnN2Tt8A","E4dI3brezio","EGzdYL3aXPo","EUYi8F_gx9w","EXoP18t1tFI","EfPDIU-yGJo","EhoXiHqSxBA","EvmXbPVy1xg","Ewt487gT77o","Exr6G0qWF00","F8DhWeWu9Yw","F8ELbRnHMAQ","F8IfnuNMDKU","F8Ssy1LwXmA","FM3vFjWkS74","FOBLP2u5JS8","FOgqnjASnoY","FX5-yq5OPEQ","FZk4HOOwKZA","FbdsTraaY9Q","FfforGsXXKM","FoDRo7Aj84E","G0kLtQPWPq0","G57XYXjTijs","G7TDqNN8xlg","G7Ym9DmSz-A","G7megUHUqFo","GBK0B6PZSuA","GDcjdba4_Ng","GFcYVgK1Rmg","GSUgfZk3_WA","GUKdppdCULA","GVsgLuvZxvE","GgU8Jo7Ulm0","Gh_vABqOotU","GrfRZEa6hZ0","GukfMwnUTno","H0mMQpGozjs","H0sK1jMTCnE","H354vK8qtaE","HBpHLRP46sI","HCVQ6i75d_g","HCrCgDyjs4k","HJbi3k-Wn30","HOPCM6Rd91E","HP1nc4ttqos","HRg7bX_rcGk","HjwLwkeoOhE","HnAvGt5ZPAs","HnrMlylUrA0","Hp5b646QNtg","I0BvRR43khQ","I2xRyMMuPs4","IG-DHLX-i8E","IPOdmZ5n-Yo","IQQ_-3T9wgg","ITa1KKXL93Q","IY4lsuy7hOk","IZkIgcwyLiQ","Ic6VOQvH_AY","IjlIsEiTY1I","IqMjhUZKi5w","IrrfSL5hYNc","J3K5YDYEEMc","J7opxeN2P7A","J87XSfWvmIo","J8HCG9lIsF8","JCfdgj5OmNQ","JIa_zQeYtlc","JLEUSKq4cX4","JLQfUxufF14","JQXyXJ8W60E","JSDD06xhttE","JVaAfZy9TwE","JYD3fRPdOUI","Jaua29JjNnA","JfYv-9tZ1YM","Jgip6O88mLM","JoWrVO47-Xs","JrkctknJcKQ","JsQRdUUICI0","JwP3wcAVXdY","K3e6luCi05g","K6-TeAuaQ4s","KA4_tQ-OIMs","KBGoTUhLmns","KQ35U7-T4ZM","KTgg4lqzu7c","KWYAr3Ik6bQ","Kb_kNpY-Vms","KjCMe2VsC8Q","Ks1ZyWJkI3g","KvgUG06qiaU","L2_cKPV3x0w","L3piObjb9h0","L7ipxNqJhKc","L9PT8biqSsA","LALFNgiI27A","LFWHX47Maq8","LHZanKHaiRA","LOFLJ-8G-5w","LORxUTsdIVY","LQlMVAPjGEU","LRtjVvSKB5M","LTmxLBoATVU","LUjmtJy2v_4","LUqmrzDMKtM","LWy2LagXLM4","Lq05czpkKKE","LwB2AvbmnRs","LwFjXyjbsyk","LxUZH-Wbfvs","Lxr0oIR1Ja0","M1idv-BTmMY","M7c-4i62lc0","M81h8ynW49M","MDZZG7ZuYAQ","MG__120uBL8","MOyLsgilEvo","MXJ5zDx0p_I","MbH-tHWNdLA","Me2uSIB-bzA","MgLwvsPyoTw","Mn2J3hw24_o","MoCv-aUFJPg","MoMXWR9BegA","MybU_-3gEu0","N-Q_YvXszco","N4JiKsYveMY","N6UTeRH5MFg","NADBs6yByyY","NEjyCCTTgsI","NEmMECVdDnI","NJVVJJVnGN8","NQd10S-Hfo4","NS2wz_kcSgg","NSmW249AP4U","NUxFNCv-SFg","NfQD-Mkr2qQ","NgpR7AMpGWg","Nm9codc_zwk","Nrn_EX_FFSM","NrzbZaSMa_k","NyYQEHp4PXo","Nz2jnGNTWjM","O0igLZrCMtw","O3HNIXsoiCc","O5R7XXn2qXs","O6ewTGtnrkw","O75-62slhpU","O8fDLLopf5Y","ODPtx0y7a_U","OHAk26uyKSI","OHCUhxi-h4Y","OSZmGwpCAIo","OYwigSM5PHk","ObsNpCRC6uY","OdzXnvBSSzw","OgQI_Of60Lc","OlofY_WhHJE","Oq92eocJY28","OsGSt8TvM80","OtFZI6as5L4","OtrjLZYIouk","OuTvGtU8VcM","OudYE72uYCI","Ozh6biJ3Re4","P0x4JLSXtck","P8F2ykaWkis","PA7_efm2LKI","PJ_quZRoO7w","PJtrF7mQ3pY","PVg9kJftDHw","PYwjY0_bRnQ","PdkqrJWmmEI","Pn28BOgWGok","Prp3J_jaGGs","Pwni5G_rUkE","Q-2x9rYy3bk","Q-GGhqUHs_A","Q-iSfhx-kHA","Q6Rq2b3cw_I","Q7UrWeCcmBc","QB0S0a5UP14","QBSDxgTA85Y","QEpV0gH9Lnc","QI9O3f43w20","QLaIgUccZ_Q","QNJPu_iG7NM","Qcpxzxh4MfM","QhiHMOSBqJs","QrYwaNhsGwE","R6kdgW4Dby4","R8piP2Rot8E","RCe3-0HD3yU","RFosHOuu5JM","RHnlUTo_uPU","RIkV3J7mXOw","RWQ8ckGsqt0","RdJU-z0zwsU","RdesK4uJBM8","Re0ISStLWNY","Rk0TnEU26Jg","Rknvw9Fqm1o","Rm4Gbm6a-dU","RoLiSWH3dqc","RptchxZ4UH8","Rs9fEUvb3Xw","RzSMwaMh2UY","Rzg7US49Pgg","S6l8i_zyWj8","S80gYNK0p78","SA0F7ZpZUFc","SArELdM4uxc","SDCghzmdzEE","SL828pMxmDE","SYk8n916pRE","SaapxaYP7Lc","ScHM6ROYVeg","Sdjz4RifmKs","Se_wq-V0JIw","SiqugjPkEEs","SjeZucw8hTE","SpaSjbRM8nQ","StP8k73KuHU","Sw2gZEP-1og","T79pm1jukP0","TAPBqyiCYfw","TI2uEx314Gw","TJ4uy9eBxgo","TKCwgIiXGKE","TMT3tTQcfMo","TOJInQF4nLo","TfyWl5PPpd8","TkKhKroFSOI","TnHzUz6uawY","TowWdbKhRqY","TqQYSiSCXdo","Trxg0pKJmvY","Ts6Zl_j68D0","TsuYgex8g7k","TtkxQV1a0h0","Tu2gQvpQbFE","TuiA9uMlohg","UAQfserbXIY","UDJ-oL6Te80","UGOUq4Ib4Bk","ULwcHymEjRg","UOjZ87mZhAA","UX2Jkfx9TJE","UYcjhbAaTyU","UZQNWfYwG50","U_JqWc3Zrww","UjksmNdu-cY","UkgjvK2SHIU","UnQLXS2NElE","UsX2b67GpYE","UtuJzUeAIYE","V0wIWgJprv0","V33MEKjAvR4","VAHb4j_anCc","VJzF7P5-fv8","VKYngs2X6C8","VLc6KILSPu8","VMIGMTfmiPY","VMMlfNx6kmI","VOAr7bD1ySo","VSOw7it0RTw","VTselBkXuro","VWbaGQygcF4","VczbtXfWt7U","VgJbhkyLp70","ViUKNtPGKa0","Vodz_WmgQ0o","VqhtF6ENrk4","VwCxiTVqrqY","VwlcX5aRj2M","W-HTU4Inzbg","WDS6az7e0Ys","WIse-6z7QqU","WPT4pFGKBc8","Wbap-iLH5Mk","Wfi04xgfQbE","WjEbpHY7-1g","Wjcj_hmVJzo","Wm4f7E57y3Q","WnEMB3VORAw","Wpc7PZwvz7k","Wqi9hukPcC0","WvQz0maLaq8","WwLjPv0xKqs","WyQbkjF_P74","WyxtGzfZrgE","X0B0mD8CXlk","X0ehDo7a_pM","X0lMcfhJ6LQ","X4TPMn6KCDk","XESWOZZxupw","XH4lCeJccJs","XIg0UkSbkyU","XLPs89mkHuw","XQWjvp3wjpo","XQmCsB3MI8k","XWq-simOvvs","XYLuLW7Rcdw","XaKsL8A9c_I","XbVI2Szv1gU","XiNbLACXk5U","XlZm7wip73A","XnKEXB99Tcw","XrXEGncXcVo","Xx-QsG27yvE","Xxf-IWmCIcI","YE-7MsslP8c","YVu9UinljL0","YZGLA_F_UGw","YfZLQHgemso","YgzpBKtqmKY","YhbsV4udlY4","YhuxTmOLbK8","Yil9JUyy23U","YlqfA9TZ41A","Yo6UcXn4_kM","Yr-638dCmPE","Ysmp234Y1-M","YvnkIz9h87U","YyXGHYvFqlE","Z0QvgqU9P9w","Z0rjzalRGEU","Z6_ENp_fO_Y","ZCBQa1yN1Io","ZFl8nH7dLTQ","ZGw6ifjNNTo","ZMXJi32pcI8","ZNjAPIYsJIk","ZPYBH-TWgfI","ZQL_jhRu_Fs","Zd56gVAzfT0","ZhCYR6YC5MA","Zo5hkSrrcrQ","Zs5Iclnxsyw","ZyIs-O_Mp1Q","_-LmruYasTk","_5bZqr2l2Rc","_5vrDn_fYMA","_9K--b2QyLM","_A7JkLjLMfc","_DMUO55INFI","_VtKNM6TCAc","_bRxGaDv1T0","_efLLmVcgH8","_etyIKenc8E","_m38WbRlzv0","_p9hQcXDBoI","_pvzSQ46EGw","_wk6btuBBbo","_woVzb8-2LY","a0kqTzlroKE","a79ijGIeU74","a7SWUhbG4P4","aCbqrF1Q_Ps","aI0RU4_uJFo","aLRmcVU2oWw","aWnG1Joe8zo","aXW6qrrL_yE","anIHEU6eLfE","ap5nfZBunUI","axu5LcHz8ig","aydJebb1fWs","ayoU6p3zOYo","azmgh5tF2qM","b1lfun7NU8I","b3Olil4QqkM","b5xoJzUeUfM","bCqwyxsMj-Q","bDP0S9aYReE","bKPKau4pmYE","bXZvhwhKZ1w","bYh-OpeJsT4","bbrJIiPha80","bczzFYQGIIY","bf8_xCWZP0M","bkc1-phGTUE","bmbgbc55YDU","boVnBHjGBPY","bp7Mjoqcw9o","bqmIEasM0Gk","bzzf8rjqKW0","c-FZ_ciYUgs","cG3jm_1Lems","cGYta0hMPIE","cHtyn3gf338","cM34X4W92bY","cPiqabUSXo4","cUJrkZYZCBA","cWfuMUWXxes","cZ0cHer5iWI","cjUjtc5Clyw","cjnLn1JCrwQ","cl67IgjJDiw","coWRPekk1Gs","cqVRjs3BPoQ","cuFGr6kmsCQ","d2JY1VL2SVA","d7gmZ0zeNU0","d7pclTwOJb0","dCP3QYiVJjo","dLnYry6AR9U","dZNxwb3znGo","dijqhucWm_c","ds4Kl_lX-GQ","dxj-KFimOy8","dy6Ly3YniKo","e-SfvM4FtNA","e-qqA7CR_9g","e7MHObyR5ZY","eBM2qs9ebXk","eC9dqItps_4","eFhgeGanN8g","eTArfoeeUcw","eU4LMw57-u0","eY2Ti7gdzu8","ec01ScyUSZM","elDz7XS1fSI","evFhGA_p1Lw","ez2zqQohjLs","f-1NBmtQEC0","f17MyzUh5ik","f9eh11Jbfe8","fE_CEOH9Bvk","fFksWW7pyKw","fGOisJHCcrI","fQmOQWvkncA","fRc_Qs62vaw","fl4ibeHnCPI","fmV4e_zWnyI","fxH1rPwrzeQ","fzNkt3dG4l0","g4Ps8IyhKpw","g5bI2a_0SmQ","gHVrj1fgHkw","gRpsgoQYbgA","g__xhI9nxvg","gd_kfWB7F2s","gjyikf1RR_8","groRtHoAQXQ","gxYjLaJ1UTk","h-DOWBqpqOo","h5K-Prc-Yjg","hN7D4Q1GEsQ","hZ-NQTkl2rE","hdC8mz4Zwh8","hm1XwUfA3cg","hmuPOEIJ3Vw","hoX6Z9ryjwY","hrLy2EEbUVY","huXBuXG0HbI","i1Vp-yp-ls4","i3p7kpi70do","i4YxQXwy-6s","i8j0m9FHEag","i9avQPTz4_c","iAEABvjm6FQ","iEcY35crF1A","iGO49V_B9xU","iHR6JcSIcOI","iOgz6SSiXkY","iTEF-pt37Qc","iTlr3H70dkI","iWVV0UKWqk8","iY4UWQObOwY","ia5JMQQ9NZo","ibGKJknrd1s","ihCAnCF55Xg","iiOfE_3e_HQ","isUMOjjnaMs","iwud9dpL8k4","j0rkJ_KJkZQ","jEz1Y_diyIA","jJD4OufcFuU","jLX-PKZu-LI","jLXW6iHOIxQ","jLmnzAfhUwk","jMl4l-_xep4","jScso_Zhw-o","j_5cdwIFM4U","jhqeHD71Vlg","jz5uLO9Imi8","k-sHJXL3m1k","k61UmCDzDGo","k7zvi95IA50","k81Y217Zpxg","k8lYn6huV4Y","kE78O2iHG-Y","kGJKyv1q49g","kN4waCh4u3s","kRRqpuBpIPk","kbmBibeaO5Q","kg3B8AYUnvs","khEoMchxiGI","kkwXVExCjg4","koCb0LafyJY","koPihlNwpLQ","kqFuh5NIvEk","kqX1u7MDRsU","kuNM2nxdgSQ","l2DSAGSEZ2g","l8ULRIaOJes","lEe_pegEfoY","lEli_nRhhCQ","lF5AV-upapw","lFjH_sFH9kU","lG3IEfuZMHc","lIwVAzuLlO0","lNi69VrCCoI","lR0sgDD3ZW8","lRJ4uYhn0lk","lVWbFTDhcx0","lWqHkOL1FFc","lXrujSvVuzY","lY-j18Gk6Bk","lZEl5_9BAGE","lx3ET1-Vjeo","lxLgcX9W9b8","m5vjWXkx8P0","m8820oWxXjs","mB7Kydg9B0o","mCgoA_IBCRA","mNtiJ04Y4cI","mR1LeoaJZ28","mSSUDuwilxI","mTrRoJYQk4Y","mXDJARHAgmQ","mc7e4HghJVU","mk7-yqaD5ek","mkPVbufgtOw","mwlU20g9mpc","n0HMtzqsB7k","n0UNHqKzozs","n2pmXqT07M4","n4ppoDqvzy4","nB66PnWI-iI","nJdeEGq1_zQ","nMNVZ1lGkIU","nPB9yluIKog","nPNN4Lmp6gM","nVhi0w-bkTI","nWxItMsw8Ow","nX08kzCzOgw","nZD75EyB_Eo","nZnGvNsB1yg","ne2N3mzhq-w","nj_ytbQ5efQ","nkVQ_AZ4IOE","nkxvr-vo1l0","nsN6572vInM","nsf9hIfNr5k","ntOQGA3jKI8","ntbJvZB07oY","o-amulE3tD4","o0inQsWm8dw","o24qxJZCgrk","o5masH7cv4w","o7dD3c8f-Lo","oBE-lhubQ2k","oJXGU2zL3lM","oPjnCzOc7Sw","oTPHjMfZU9Q","oV8q0WG9J0w","oVKY-BhQkRc","oZVALzWhlcU","oa1_xQul3b8","oc8m7ZqAJBA","oeoTpmTCRiI","oncm5WWtNz4","osg21WZ9OV4","p2k6o-PPItg","p3EVBlqTrNA","pFpOphqT2F0","pNHsQAVJ6CQ","pP4ypEn6lCo","pQmkcCPyz08","pS5HRNLENTI","pTC9RVjwWZQ","pUlvKVrhF6M","pXFR1Gf_OlI","peCHJBtkeKU","pfGfKwBoLnM","pgT4HOFJiqM","pthi8121j7w","pyYyRGSYQ28","q-7lMHvHUVU","q1hPs4EpwLE","q8AT7uIlZYA","qAg8BWVr0-Q","qCXFqJh5n6I","qCcLkmCiyQA","qD2auXoriQc","qF02iL_i0wE","qI9PAnZOQ0k","qILvdYeyt4Q","qJPsJTjew64","qOfYk9TmJtE","qOwh_Ps2lxA","qUQNJmHU6zs","q_W-SvDZkUY","qmCXtjuJ6OI","qq6ZpXKcfRo","qqNTC3aj_Ms","qwebpRoS2FE","r-qFBWvSnDU","r6RaFf0VEYY","r7MgJM0zmlk","r8Ax6koMA5Y","rBJy8hjURgo","rG_AEI6muT0","rHfjbahhjAI","rIVDHKZlcnU","rNbn_Q08xlM","rNidoH6Djzs","rSuWpm_utxY","re6NSre9JCk","rgBidLlQ7ew","rjcJvfAXnY0","rjikMGZupo0","rl9vapPsJ20","rpzAcHTe0WE","rrAHNYFP_ZY","rv3zno4eUnw","rxVw7HZlRmw","s49icoMAcwY","s8Fh_LgNX3A","sARpL-E9ahU","sC6aYb_IgvM","sCe_5rOLI-4","sELc49EnFYo","sKitjB3-qRw","sMxhmqWs_wg","sPvb-39mSdY","sSwNIX8vvpg","sWfVzDtiYtw","sXgpjREn4ig","sjo69o8zjb4","suA7uKqpqZs","syhEbK99TSc","t6Gj1pkQNtQ","t7PUfbVxv2g","t8xTjgv5ieM","tFp5zhNbfbk","tMUW2UDl-40","tNc8uYy1aVM","tYKyelpwzPE","tfWEFBvogug","tg1AH8xOmII","tjLP0Xj90uc","tjM7mpOSG-M","tm36KEKwuSQ","tnXbEvPSCyM","toA9k5KTBMk","tx1cC1-6Avk","u2ycYUrrpA0","uAF5xPw3xTA","uCmmKObvbo8","uDDqf9PyBZA","uDxZsZvG9A4","uI_y2JZZRfs","uYE_PBxbx9w","uZCCmSVVsTY","ubl5FH7bJiI","uh_zmD_X1Ys","um61c6VHenQ","unCvDGRvFUo","unr6CMIZpWU","uqlYHo0n1wc","utoPmhTfmik","uye8BzmC_jE","v2UVLr_Lj2k","v6en1a7qxSY","vClVqp6PZeE","vDTXCEQPj1U","vFYQjSRzzX8","vH-7G0B2jlE","vPZ7Ow742qI","vUiNjNbfmZE","vVQ9cRMWQxc","vZaOvJ5iC_Q","vdEuYTkqE4o","vdGLpGLpAV4","vf8ZXCPTf8A","vl1OEbharXY","vnzr37Ze31g","vppZNmh8LeM","vuiHmuWUuzc","vvVEe76Smls","vyqWAF3s69E","w77YcxU3Uw0","wGRlYFjb1Ts","wIlqxUuenUM","wKIsF5aRknk","wNBUed9o80Q","wOWQZjPeIeo","wQw8bnv8XU8","wTOV5R6KGBw","wU9l4ljeC8A","wV0MZhT54g8","wV9dcCwHFto","wXwqdnx3jXs","wYETX8Tl87I","waJkh8FsRT8","wblV6eIgAYg","wdqXLLwAAsM","weLlaXdlAro","wkbSwRtEZ9I","wpOv9mfuhmY","x1CWvM8xUAY","x53EAQxVrZY","xB8a2UdGwNo","xBe5xN5Kc8Q","xE7--ZszSzI","xKszs92OPXw","xcZ8p49bY4Y","xhSVgJ8IVzY","xiiHhBBckQY","xmDIhR1j55E","xsjdHQ80FuI","y5EmMnGiy9Q","y5mkdjG9xtA","y6RcLM7C-ak","yCQTYUySMNY","yGY5h_QvLeY","yRHejoYnAMw","yRKQIFE9LCQ","yRw1TLK-yK4","yZqNt0B5Wk0","ybPoZDRx8e0","ydVKpQE-zr0","yghySChQkdk","yjmwTWPpD7A","yk4W8vYpKok","ykxm2t5cmIQ","yn5iB74vIFg","ypQcq3kSxT8","yyszrnhW7FA","z-_S8ftF450","z4aDEsGOTms","z7zQx_8rtuw","zEmiyhEH758","zJ0nlBScRr4","zK_aqxUVxNE","zLIn83wEmLw","zODR8AwHT-s","zONGVaONKe8","zbLfenysz80","zhAqo-h2BDI","zpORwH37viU","zt9WQLd4Ris","zvF1t0eRDas"]);
const data = new URL('astra-window.json?v=dfdaa59608e7', document.currentScript.src);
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
