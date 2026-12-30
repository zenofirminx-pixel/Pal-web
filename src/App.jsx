import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, Bell, Bookmark, Camera, Check, CheckCheck,
  ChevronDown, CircleHelp, Compass, Ellipsis, Heart, Home, Image as ImageIcon,
  Languages, LogOut, Menu, MessageCircle, MessageSquare, MoreHorizontal,
  Plus, Search, Send, Settings, ShieldCheck, Sparkles, UserRound, UserRoundPlus,
  Users, X, RefreshCw, Trash2, Copy, ExternalLink, LockKeyhole, Eye, EyeOff
} from 'lucide-react';
import { api, authApi, profileApi, socialApi, assistantApi, securityApi, imageSource, imageToBase64 } from './api';
import PalMarkdown from './PalMarkdown';
import { t, setLanguage, getLanguage, LANGUAGES } from './i18n';

const BLUE = '#087BFF';
const initials = (u = {}) => `${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase() || (u.username?.[0] || 'P').toUpperCase();
const fullName = (u = {}) => `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username || t('pal_user');
const usernameLabel = (u = {}) => u.username ? `@${u.username.replace(/^@/, '')}` : '';
const dateLabel = (v) => { if (!v) return ''; let value=v; if (typeof v==='object') value=(v.seconds||v._seconds||0)*1000; if (typeof value==='number'&&value>0&&value<1000000000000) value*=1000; const d = new Date(value); if (Number.isNaN(d.getTime())) return ''; return new Intl.DateTimeFormat(getLanguage(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d); };
const getArray = (o, key) => Array.isArray(o?.[key]) ? o[key] : [];
const copyText = async (value) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {}
  try {
    const field = document.createElement('textarea');
    field.value = value;
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.focus();
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (copied) return true;
  } catch {}
  window.prompt(t('copy'), value);
  return false;
};


function Avatar({ user, size = 'md', onClick }) {
  const src = imageSource(user?.photoURL || user?.avatar || user?.photoData);
  return <button type="button" className={`avatar avatar-${size}`} onClick={onClick} aria-label={fullName(user)}>
    {src ? <img src={src} alt="" /> : <span>{initials(user)}</span>}
  </button>;
}

function Brand({ compact = false }) {
  return <div className={`brand ${compact ? 'brand-compact' : ''}`}><img src="/pal_logo.png" alt="Pal" /><div><strong>Pal</strong>{!compact && <small>MESSENGER</small>}</div></div>;
}

function Notice({ notice, clear }) {
  if (!notice) return null;
  return <div className={`notice ${notice.type || 'info'}`} role="status"><span>{notice.text}</span><button onClick={clear} aria-label={t('close')}><X size={16}/></button></div>;
}

function AuthScreen({ onDone, setNotice }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ firstName: '', lastName: '', username: '', birthDate: '', gender: 'prefer_not_say', email: '', password: '', code: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const change = (key, value) => setForm(p => ({ ...p, [key]: value }));
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      let result;
      if (mode === 'register') result = await authApi.register(form);
      else if (mode === '2fa') result = await authApi.twoFactor(form.code);
      else if (mode === 'verify') result = await authApi.verify(form.password);
      else result = await authApi.login(form.email, form.password);
      if (mode === 'register') { setMode('verify'); setMessage(t('account_created')); return; }
      if (mode === '2fa') {
        if (!(result.user?.emailVerified ?? false)) { setMode('verify'); setMessage(t('confirm_to_activate')); return; }
        onDone(result.user); return;
      }
      if (mode === 'verify') { const u = result.user || (await authApi.me()).user; if (!u) { setMode('login'); setMessage(t('sign_in')); return; } onDone(u); return; }
      if (result.twoFactorRequired) { setMode('2fa'); setMessage(t('enter_2fa')); return; }
      if (!(result.user?.emailVerified ?? false)) { setMode('verify'); setMessage(t('confirm_to_activate')); return; }
      onDone(result.user || null);
    } catch (err) { setMessage(err.message); }
    finally { setBusy(false); }
  };
  const title = mode === 'register' ? t('join_pal') : mode === '2fa' ? t('security_check') : mode === 'verify' ? t('verify_account') : t('signin_pal');
  return <main className="auth-page">
    <section className="auth-panel"><div className="auth-mobile-brand"><Brand/></div><form className="auth-card" onSubmit={submit}><h2>{title}</h2>
      {mode === 'register' && <div className="form-grid"><Field label={t('first_name')} value={form.firstName} onChange={v=>change('firstName',v)} required/><Field label={t('last_name')} value={form.lastName} onChange={v=>change('lastName',v)} required/><Field label={t('username')} value={form.username} onChange={v=>change('username',v)} placeholder="firmin"/><Field label={t('birth_date')} type="date" value={form.birthDate} onChange={v=>change('birthDate',v)} required/><label className="field"><span>{t('gender')}</span><select value={form.gender} onChange={e=>change('gender',e.target.value)}><option value="prefer_not_say">{t('prefer_not')}</option><option value="female">{t('female')}</option><option value="male">{t('male')}</option><option value="other">{t('other')}</option></select></label></div>}
      {mode !== '2fa' && mode !== 'verify' && <Field label={t('email')} type="email" value={form.email} onChange={v=>change('email',v)} required autoComplete="email"/>}
      {(mode === 'login' || mode === 'register' || mode === 'verify') && <label className="field"><span>{t('password')}</span><div className="password-wrap"><input type={showPassword?'text':'password'} value={form.password} onChange={e=>change('password',e.target.value)} required autoComplete={mode==='login'?'current-password':'new-password'}/><button type="button" onClick={()=>setShowPassword(!showPassword)} aria-label={t('show_password')}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>}
      {mode === '2fa' && <Field label={t('verify_or_recovery')} value={form.code} onChange={v=>change('code',v)} required autoFocus/>}
      {message && <div className="inline-message">{message}</div>}
      <button className="btn btn-primary btn-wide" disabled={busy}>{busy?t('loading'):mode==='register'?t('create_account'):mode==='2fa'?t('verify'):mode==='verify'?t('verify_continue'):t('sign_in')} <ArrowRight size={17}/></button>
      {mode === 'login' && <button type="button" className="text-button" onClick={()=>{setMode('register');setMessage('');}}>Pas encore de compte ? <b>{t('join_pal')}</b></button>}
      {mode === 'register' && <button type="button" className="text-button" onClick={()=>{setMode('login');setMessage('');}}>{t('have_account')}</button>}
      {(mode === '2fa' || mode === 'verify') && <button type="button" className="text-button" onClick={()=>{setMode('login');setMessage('');setForm(p=>({...p,password:'',code:''}));}}>{t('back_login')}</button>}
    </form></section></main>;
}

function Field({ label, value, onChange, type='text', required=false, placeholder='', autoComplete, autoFocus=false }) {
  return <label className="field"><span>{label}</span><input type={type} value={value ?? ''} onChange={e=>onChange(e.target.value)} required={required} placeholder={placeholder} autoComplete={autoComplete} autoFocus={autoFocus}/></label>;
}

const SoraIcon = () => <img className="sora-nav" src="/sora_logo.png" alt="" />;

function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState('home');
  const [notice, setNotice] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [settingsSection, setSettingsSection] = useState('main');
  const [publicHandle, setPublicHandle] = useState('');
  const [profileRefresh, setProfileRefresh] = useState(0);
  const clearNotice = () => setNotice(null);
  const notify = useCallback((text, type='info') => { setNotice({ text, type }); window.clearTimeout(notify.timer); notify.timer = window.setTimeout(()=>setNotice(null), 6500); }, []);

  const refreshProfile = useCallback(async () => {
    const data = await profileApi.get();
    setProfile(data.profile || {});
    return data.profile || {};
  }, []);

  useEffect(() => {
    const path = decodeURIComponent(window.location.pathname).replace(/^\/+|\/+$/g, '');
    if (path.toLowerCase().match(/^pa?l\./)) setPublicHandle(path.slice(path.indexOf('.')+1).replace(/^@/, ''));
    (async () => {
      try {
        const result = await authApi.me();
        if (result.success && result.user) {
          setUser(result.user);
          try { await refreshProfile(); } catch { /* auth remains valid */ }
        }
      } catch { /* logged out or session expired */ }
      finally { setChecking(false); }
    })();
  }, [refreshProfile]);

  const go = useCallback((next) => { setView(next); setSelectedUser(null); setSettingsSection('main'); setMobileNav(false); if (window.location.pathname !== '/') window.history.pushState({}, '', '/'); window.scrollTo({top:0,behavior:'smooth'}); }, []);
  const openProfile = useCallback(async (target) => {
    if (!target) return;
    const username = String(target.username || '').trim().replace(/^@+/, '');
    setSelectedUser({ ...target, username });
    setView('profile'); setMobileNav(false);
    if (username) window.history.pushState({}, '', `/Pal.@${encodeURIComponent(username)}`);
  }, []);
  useEffect(() => {
    const onPopState = () => {
      const path = decodeURIComponent(window.location.pathname).replace(/^\/+|\/+$/g, '');
      if (path.toLowerCase().match(/^pa?l\./)) { setPublicHandle(path.slice(path.indexOf('.')+1).replace(/^@/, '')); setView('search'); }
      else { setPublicHandle(''); setSelectedUser(null); setView('home'); }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  useEffect(() => {
    const expired = () => { setUser(null); setProfile(null); setView('home'); };
    window.addEventListener('pal:unauthorized', expired);
    return () => window.removeEventListener('pal:unauthorized', expired);
  }, []);
  const logout = async () => {
    try { await authApi.logout(); } catch (err) { notify(err.message, 'error'); return; }
    setUser(null); setProfile(null); setSelectedUser(null); setView('home'); setPublicHandle(''); notify(t('logout'), 'success');
  };

  useEffect(() => {
    if (!user || !publicHandle) return;
    (async () => {
      try {
        const result = await socialApi.search(publicHandle);
        const match = getArray(result,'users').find(u => (u.username || '').toLowerCase() === publicHandle.toLowerCase());
        if (match) openProfile(match); else notify(t('no_users'), 'error');
      } catch (err) { notify(err.message, 'error'); }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, publicHandle]);

  setLanguage(profile?.language || user?.language);
  if (checking) return <div className="loading-screen"><Brand/><div className="spinner"/><span>{t('loading')}</span></div>;
  if (!user) return <><AuthScreen onDone={async u=>{setUser(u || {}); try { await refreshProfile(); } catch {} notify(t('app_name'),'success');}}/><Notice notice={notice} clear={clearNotice}/></>;

  const displayUser = profile ? { ...user, ...profile } : user;
  const navItems = [
    { id:'home', label:t('home'), icon:Home }, { id:'search', label:t('search'), icon:Search },
    { id:'ai', label:'Sora', icon:SoraIcon }, { id:'notifications', label:t('notifications'), icon:Bell },
    { id:'messages', label:t('messages'), icon:MessageCircle }
  ];
  return <div className="app-shell">
    <main className="main-area">{view!=='ai'&&<header className="topbar"><Brand compact/><b className="brand-word">Messenger</b><div className="topbar-actions"><Avatar user={displayUser} size="sm" onClick={()=>go('settings')}/></div></header>}
      <div className="page-wrap"><Notice notice={notice} clear={clearNotice}/>
        {view==='home'&&<FeedView user={displayUser} notify={notify} openProfile={openProfile} go={go}/>}
        {view==='search'&&<SearchView notify={notify} openProfile={openProfile} openChat={()=>go('messages')}/>}
        {view==='messages'&&<MessagesLocked go={go}/>}
        {view==='notifications'&&<NotificationsView notify={notify} openProfile={openProfile} go={go}/>}
        {view==='ai'&&<SoraView profile={profile} notify={notify} onBack={()=>go('home')}/>}
        {view==='profile'&&<PublicProfileView target={selectedUser} notify={notify} openProfile={openProfile} openChat={()=>go('messages')} currentUser={displayUser} go={go}/>}
        {view==='settings'&&<SettingsView section={settingsSection} setSection={setSettingsSection} profile={displayUser} setProfile={setProfile} refreshProfile={refreshProfile} notify={notify} logout={logout} go={go} onAvatarUpdated={()=>setProfileRefresh(v=>v+1)}/>}
      </div>
    </main>
    {view==='home'&&<button className="fab" aria-label={t('create_publication')} onClick={()=>{document.getElementById('post-composer')?.scrollIntoView({behavior:'smooth'});document.getElementById('post-text')?.focus({preventScroll:true});}}><Plus size={30}/></button>}
    {view!=='ai'&&<nav className="mobile-bottom-nav">{navItems.map(item=><button key={item.id} title={item.label} className={view===item.id?'active':''} onClick={()=>go(item.id)}>{item.id==='ai'?<SoraLogo size={30}/>:<item.icon size={25}/>}<span className="sr-only">{item.label}</span></button>)}</nav>}
  </div>;
}

function EmptyState({ icon:Icon=Activity, title, text, action }) { return <div className="empty-state"><div className="empty-icon"><Icon size={25}/></div><h3>{title}</h3><p>{text}</p>{action}</div>; }

function FeedView({ user, notify, openProfile, go }) {
  const [posts,setPosts]=useState([]); const [loading,setLoading]=useState(true); const [text,setText]=useState(''); const [photo,setPhoto]=useState(null); const [posting,setPosting]=useState(false); const fileRef=useRef(null);
  const load=useCallback(async()=>{setLoading(true);try{const f=await socialApi.feed(30);setPosts(getArray(f,'posts'));}catch(e){notify(e.message,'error');}finally{setLoading(false);}},[notify]);
  useEffect(()=>{load();},[load]);
  const publish=async()=>{if(!text.trim()&&!photo)return;setPosting(true);try{await socialApi.createPost(text.trim(),photo?.data,photo?.mime);setText('');setPhoto(null);notify(t('ok_posted'),'success');await load();}catch(e){notify(e.message,'error');}finally{setPosting(false);}};
  const choosePhoto=async(e)=>{try{const item=await imageToBase64(e.target.files?.[0]);if(item)setPhoto(item);}catch(err){notify(err.message,'error');}e.target.value='';};
  return <div className="feed-layout"><section className="feed-column"><div className="composer card" id="post-composer"><div className="composer-top"><Avatar user={user} size="md"/><button className="composer-prompt" onClick={()=>document.getElementById('post-text')?.focus()}>{t('whats_new')}</button></div><textarea id="post-text" rows="3" value={text} onChange={e=>setText(e.target.value)} placeholder={t('whats_new')}/><div className="composer-bottom">{photo&&<div className="attached-preview"><img src={imageSource(photo.data,photo.mime)} alt={t('image_preview')}/><button onClick={()=>setPhoto(null)}><X size={14}/></button></div>}<div className="composer-tools"><button className="tool-button" onClick={()=>fileRef.current?.click()}><ImageIcon size={18}/> {t('add_photo')}</button><input ref={fileRef} hidden type="file" accept="image/*" onChange={choosePhoto}/><span className="muted">Partage avec respect.</span><button className="btn btn-primary" disabled={posting||(!text.trim()&&!photo)} onClick={publish}>{posting?t('please_wait'):t('publish')} <Send size={15}/></button></div></div></div>
    <div className="feed-section-title"><b>{t('posts')}</b><button className="icon-button" onClick={load} title={t('refresh')}><RefreshCw size={17}/></button></div>
    {loading?<div className="loading-inline"><div className="spinner"/>{t('loading')}</div>:posts.length===0?<EmptyState icon={Users} title={t('no_posts')} text={t('posts_appear')}/>:posts.map(post=><PostCard key={post.id} post={post} user={user} notify={notify} openProfile={openProfile} refresh={load}/>)}
    </section>
  </div>;
}

function PostCard({post,user,notify,openProfile,refresh}) {
  const [liked,setLiked]=useState(!!post.likedByMe);const [likes,setLikes]=useState(post.likesCount||0);const [saved,setSaved]=useState(!!post.favoritedByMe);const [menu,setMenu]=useState(false);const [translatedText,setTranslatedText]=useState('');const [showTranslation,setShowTranslation]=useState(false);const [translating,setTranslating]=useState(false);const [commentsOpen,setCommentsOpen]=useState(false);const [comments,setComments]=useState([]);const [comment,setComment]=useState('');const [sending,setSending]=useState(false);const author=post.author||{};
  const toggleLike=async()=>{const old=liked;setLiked(!old);setLikes(n=>Math.max(0,n+(old?-1:1)));try{const r=await socialApi.like(post.id);if(typeof r.liked==='boolean')setLiked(r.liked);else if(typeof r.likedByMe==='boolean')setLiked(r.likedByMe);if(typeof r.likesCount==='number')setLikes(r.likesCount);}catch(e){setLiked(old);setLikes(n=>Math.max(0,n+(old?1:-1)));notify(e.message,'error');}};
  const toggleSave=async()=>{const old=saved;setSaved(!old);try{const r=await socialApi.favorite(post.id);if(typeof r.favorited==='boolean')setSaved(r.favorited);else if(typeof r.favoritedByMe==='boolean')setSaved(r.favoritedByMe);notify(old?t('remove_favorite'):t('favorites'),'success');}catch(e){setSaved(old);notify(e.message,'error');}};
  const loadComments=async()=>{try{const r=await socialApi.comments(post.id);const d=r.data||r.result||r;setComments(getArray(d,'comments'));}catch(e){notify(e.message,'error');}};
  const sendComment=async()=>{if(!comment.trim())return;setSending(true);try{await socialApi.addComment(post.id,comment.trim());setComment('');await loadComments();notify(t('ok_comment'),'success');}catch(e){notify(e.message,'error');}finally{setSending(false);}};
  const share=async()=>{const handle=String(author.username||'').trim().replace(/^@+/, '');if(!handle){notify(t('unavailable'),'error');return;}const url=`${location.origin}/Pal.@${encodeURIComponent(handle)}`;const content=`${t('share_text',author.username,post.text||'')}\n${url}`;try{if(navigator.share)await navigator.share({title:'Pal Messenger',text:content,url});else{const copied=await copyText(content);notify(copied?t('link_copied'):t('copy'),'info');}}catch{/* user cancelled */}};
  const remove=async()=>{if(!window.confirm(t('delete_confirm')))return;try{await socialApi.deletePost(post.id);notify(t('ok_deleted'),'success');refresh();}catch(e){notify(e.message,'error');}};
  const translate=async()=>{if(translatedText){setShowTranslation(v=>!v);return;}setTranslating(true);try{const r=await socialApi.translate(post.text, user?.language||getLanguage());const d=r.data||r.result||r;const value=d.translatedText;if(!value)throw new Error(r.message||t('err_translate'));setTranslatedText(value);setShowTranslation(true);}catch(e){notify(e.message,'error');}finally{setTranslating(false);}};
  return <article className="post-card card"><div className="post-head"><Avatar user={author} size="md" onClick={()=>openProfile(author)}/><div className="post-author"><button onClick={()=>openProfile(author)}>{fullName(author)} {author.verified&&<span className="verified">✓</span>}</button><small>{usernameLabel(author)} <span>·</span> {dateLabel(post.createdAt)}</small></div><div className="post-menu-wrap"><button className="icon-button" onClick={()=>setMenu(!menu)}><MoreHorizontal size={20}/></button>{menu&&<div className="dropdown"><button onClick={share}><ExternalLink size={15}/> {t('share')}</button>{author.uid===user.uid&&<button className="danger-text" onClick={remove}><Trash2 size={15}/> {t('delete')}</button>}</div>}</div></div>
    {post.text&&<><p className="post-text">{showTranslation?translatedText:post.text}</p><button className="translate-link" disabled={translating} onClick={translate}>{translating?t('translating'):showTranslation?t('see_original'):translatedText?t('see_translation'):t('translate')}</button></>}{post.photoData&&<div className="post-image"><img src={imageSource(post.photoData,post.photoMimeType)} alt="Publication" loading="lazy"/></div>}
    <div className="post-stats"><span>{likes} {t('like')}</span><button onClick={()=>{setCommentsOpen(!commentsOpen);if(!commentsOpen)loadComments();}}>{t('comment_count',Math.max(post.commentsCount||0,comments.length))}</button></div>
    <div className="post-actions"><button className={liked?'is-liked':''} onClick={toggleLike}><Heart size={18} fill={liked?'currentColor':'none'}/> {t('like')}</button><button onClick={()=>{setCommentsOpen(!commentsOpen);if(!commentsOpen)loadComments();}}><MessageCircle size={18}/> {t('comments')}</button><button onClick={share}><ExternalLink size={17}/> {t('share')}</button><button className={saved?'is-saved':''} onClick={toggleSave} title={t('favorites')}><Bookmark size={18} fill={saved?'currentColor':'none'}/></button></div>
    {commentsOpen&&<div className="comments-area">{comments.map(c=><div className="comment-row" key={c.id}><Avatar user={c.author||{}} size="xs"/><div><b>{fullName(c.author||{})}</b><p>{c.text}</p></div></div>)}<div className="comment-compose"><input value={comment} onChange={e=>setComment(e.target.value)} placeholder={t('write_comment')} onKeyDown={e=>e.key==='Enter'&&sendComment()}/><button className="icon-button blue-icon" disabled={sending||!comment.trim()} onClick={sendComment}><Send size={17}/></button></div></div>}
  </article>;
}

function SearchView({notify,openProfile,openChat}) {
  const [query,setQuery]=useState('');const [users,setUsers]=useState([]);const [loading,setLoading]=useState(false);const [searched,setSearched]=useState(false);const [busyUid,setBusyUid]=useState('');
  const search=async(e)=>{e?.preventDefault();if(query.trim().length<2){notify(t('search_hint'),'error');return;}setLoading(true);setSearched(true);try{const r=await socialApi.search(query);setUsers(getArray(r,'users'));}catch(err){notify(err.message,'error');}finally{setLoading(false);}};
  const add=async(u)=>{setBusyUid(u.uid);try{const r=await socialApi.requestFriend(u.uid);notify(r.message||t('request_sent'),'success');setUsers(p=>p.map(x=>x.uid===u.uid?{...x,relationship:'outgoing_pending'}:x));}catch(e){notify(e.message,'error');}finally{setBusyUid('');}};
  return <section className="content-narrow"><form className="search-bar card" onSubmit={search}><Search size={20}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('search_hint')}/><button className="btn btn-primary" disabled={loading}>{loading?t('loading'):t('search_action')}</button></form>
    {loading?<div className="loading-inline"><div className="spinner"/>{t('loading')}</div>:users.length? <div className="user-results">{users.map(u=><div className="user-result card" key={u.uid}><Avatar user={u} size="lg" onClick={()=>openProfile(u)}/><div className="user-result-info"><button className="person-name" onClick={()=>openProfile(u)}>{fullName(u)} {u.verified&&<span className="verified">✓</span>}</button><span>{usernameLabel(u)}</span><small>{u.relationship==='friends'?t('st_friends'):u.relationship==='outgoing_pending'?t('request_sent'):u.relationship==='incoming_pending'?t('accept_request'):t('pal_user')}</small></div><div className="user-result-actions">{u.relationship==='friends'?<button className="btn btn-secondary" onClick={()=>openChat(u)}><MessageCircle size={16}/> {t('send_message')}</button>:u.relationship==='incoming_pending'?<button className="btn btn-primary" onClick={async()=>{try{await socialApi.acceptFriend(u.uid);setUsers(p=>p.map(x=>x.uid===u.uid?{...x,relationship:'friends'}:x));notify(t('ok_accepted'),'success');}catch(e){notify(e.message,'error');}}}><Check size={16}/> {t('accept_request')}</button>:u.relationship==='outgoing_pending'?<button className="btn btn-secondary" disabled>{t('request_sent')}</button>:<button className="btn btn-primary" disabled={busyUid===u.uid} onClick={()=>add(u)}><UserRoundPlus size={16}/> {t('add_friend')}</button>}<button className="icon-button" onClick={()=>openProfile(u)} title={t('profile')}><ArrowRight size={17}/></button></div></div>)}</div>:searched?<EmptyState icon={Search} title={t('no_users')} text={t('search_hint')}/>:<div className="search-intro card"><div className="search-intro-icon"><Compass size={24}/></div><h3>{t('find_people')}</h3><p>{t('search_hint')}</p></div>}
  </section>;
}

const APP_URL = import.meta.env.VITE_APP_DOWNLOAD_URL || 'https://pal-chip.vercel.app/';

function MessagesLocked({ go }) {
  return <section className="content-narrow chat-locked">
    <div className="empty-icon"><LockKeyhole size={28}/></div>
    <h1>{t('locked_title')}</h1>
    <p>{t('locked_body')}</p>
    <a className="btn btn-primary btn-wide" href={APP_URL} target="_blank" rel="noopener noreferrer">{t('download_app')}</a>
    <button className="sora-card" onClick={()=>go('ai')}><SoraLogo size={50}/><span><b>Sora</b><small>{t('smart_assistant')}</small></span></button>
  </section>;
}

function NotificationsView({notify,openProfile,go}) {
  const [items,setItems]=useState([]);const [loading,setLoading]=useState(true);
  const load=useCallback(async()=>{setLoading(true);try{const r=await socialApi.notifications();setItems(getArray(r,'notifications'));}catch(e){notify(e.message,'error');}finally{setLoading(false);}},[notify]);useEffect(()=>{load();},[load]);
  const mark=async(n)=>{if(n.read)return;try{await socialApi.readNotification(n.id);setItems(p=>p.map(x=>x.id===n.id?{...x,read:true}:x));}catch(e){notify(e.message,'error');}};
  const actor=n=>n.actor||n.user||{uid:n.actorUid,username:n.actorUsername,firstName:n.actorName};
  const label=n=>t({like:'n_like',comment:'n_comment',friend_request:'n_request',friend_accepted:'n_accepted',message:'n_message'}[n.type]||'n_activity','').trim();
  return <section className="content-narrow">{loading?<div className="loading-inline"><div className="spinner"/>{t('loading')}</div>:items.length===0?<EmptyState icon={Bell} title={t('no_notifications')} text={t('posts_appear')}/>:<div className="notification-list card">{items.map((n,i)=>{const a=actor(n);return <button key={n.id||i} className={`notification-item ${n.read?'':'unread'}`} onClick={()=>{mark(n);if(n.type==='message')go('messages');else if(a.uid)openProfile(a);}}><Avatar user={a} size="md"/><div className="notification-copy"><p><b>{fullName(a)}</b> {label(n)}</p><small>{dateLabel(n.createdAt)}</small></div>{!n.read&&<i className="unread-dot"/>}</button>;})}</div>}</section>;
}

const SoraLogo = ({ size }) => <img className="sora-logo" src="/sora_logo.png" alt="Sora" width={size} height={size}/>;
const hello = () => ({ role:'assistant', content:t('sora_hello') });
const readFile = (file) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => ko(new Error(t('err_doc_read'))); r.readAsDataURL(file); });

function SoraView({profile,notify,onBack}) {
  const [messages,setMessages]=useState([]);const [input,setInput]=useState('');const [file,setFile]=useState(null);const [loading,setLoading]=useState(true);const [sending,setSending]=useState(false);const bottom=useRef(null);const fileRef=useRef(null);
  useEffect(()=>{(async()=>{try{const r=await assistantApi.history();const d=r.data||r.result||r;const arr=getArray(d,'messages').filter(x=>['user','assistant'].includes(x.role)&&x.content);if(arr.length)setMessages(arr);}catch(e){notify(t('err_history'),'error');}finally{setLoading(false);}})();},[notify]);
  useEffect(()=>{bottom.current?.scrollIntoView({behavior:'smooth'});},[messages,sending]);
  const pick=async(e)=>{const input=e.target;const f=input.files?.[0];if(!f)return;try{
    if(f.type.startsWith('image/')){const i=await imageToBase64(f,1600,.85,'image/jpeg');setFile({name:f.name.replace(/\.\w+$/,'')+'.jpg',mimeType:i.mime,type:'image',data:i.data});}
    else{const ext=f.name.split('.').pop().toLowerCase();const mime={pdf:'application/pdf',txt:'text/plain',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}[ext];if(!mime)throw new Error(t('err_format'));if(f.size>3*1024*1024)throw new Error(t('err_doc_size'));setFile({name:f.name,mimeType:mime,type:'document',data:await readFile(f)});}
  }catch(err){notify(err.message,'error');}finally{input.value='';}};
  const send=async()=>{const value=input.trim()||(file?t('analyze_file',file.name):'');if(!value||sending||loading)return;const attachment=file;setMessages(p=>[...p,{role:'user',content:value,attachment}]);setInput('');setFile(null);setSending(true);try{const r=await assistantApi.send(value,getLanguage(),attachment);const d=r.data||r.result||r;const reply=d.reply||r.reply;if(!reply)throw new Error(t('err_no_reply'));setMessages(p=>[...p,{role:'assistant',content:reply}]);}catch(e){notify(e.message,'error');}finally{setSending(false);}};
  return <section className="sora-page"><header className="sora-header"><button className="icon-button" onClick={onBack} aria-label={t('back')}><ArrowLeft/></button><SoraLogo size={45}/><div><b>Sora</b><small>{t('smart_assistant')}</small></div></header>
    <div className="sora-messages">{(messages.length?messages:[hello()]).map((m,i)=><div key={i} className={`sora-bubble ${m.role}`}>{m.attachment&&<small>📎 {m.attachment.name}</small>}{m.role==='assistant'?<PalMarkdown content={m.content}/>:<p>{m.content}</p>}</div>)}{loading&&<small className="sora-status">{t('loading_history')}</small>}{sending&&<small className="sora-status">{t('sora_thinking')}</small>}<div ref={bottom}/></div>
    {file&&<div className="sora-file">📎 {file.name}<button className="icon-button" onClick={()=>setFile(null)} aria-label={t('remove_file')}><X size={16}/></button></div>}
    <div className="sora-input"><button className="icon-button" onClick={()=>fileRef.current?.click()} aria-label={t('add_attachment')}><Plus/></button><input ref={fileRef} hidden type="file" accept="image/*,.pdf,.txt,.docx" onChange={pick}/><textarea rows="1" value={input} onChange={e=>setInput(e.target.value)} placeholder={t('ask_sora')} onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&(e.preventDefault(),send())}/><button className="send-button" onClick={send} disabled={sending||loading||(!input.trim()&&!file)} aria-label={t('send')}><Send size={18}/></button></div></section>;
}

function PublicProfileView({target,notify,openProfile,openChat,currentUser,go}) {
  const [data,setData]=useState(null);const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);const [reload,setReload]=useState(0);
  useEffect(()=>{if(!target?.uid){setLoading(false);return;}let alive=true;(async()=>{setLoading(true);try{const r=await socialApi.profile(target.uid);if(alive)setData(r.profile||r);}catch(e){notify(e.message,'error');}finally{if(alive)setLoading(false);}})();return()=>{alive=false;};},[target?.uid,notify,reload]);
  const p=data?.user||data?.profile||data||target||{};const posts=getArray(data,'posts');const relation=data?.relationship||target?.relationship||'none';
  const handle=String(p.username||target?.username||(target?.uid===currentUser?.uid?currentUser?.username:'')||'').trim().replace(/^@+/, '');const publicUrl=handle?`${window.location.origin}/Pal.@${encodeURIComponent(handle)}`:'';
  const action=async()=>{setBusy(true);try{if(relation==='incoming_pending'){await socialApi.acceptFriend(target.uid);notify(t('ok_accepted'),'success');}else if(relation==='friends'){openChat(target);return;}else{await socialApi.requestFriend(target.uid);notify(t('request_sent'),'success');}setData(x=>({...x,relationship:relation==='incoming_pending'?'friends':'outgoing_pending'}));}catch(e){notify(e.message,'error');}finally{setBusy(false);}};
  if(loading)return <div className="loading-inline"><div className="spinner"/>{t('loading')}</div>;
  const isSelf=target?.uid===currentUser.uid;
  return <section className="content-narrow"><button className="back-link" onClick={()=>go('search')}><ArrowLeft size={16}/> {t('back')}</button><div className="profile-cover card"><div className="cover-glow"/><div className="profile-main"><Avatar user={p} size="xxl"/><div className="profile-main-info"><h1>{fullName(p)} {p.verified&&<span className="verified">✓</span>}</h1><span>{usernameLabel(p)}</span></div>{!isSelf&&<div className="profile-actions">{relation==='friends'?<button className="btn btn-primary" onClick={()=>openChat(target)}><MessageCircle size={16}/> {t('send_message')}</button>:<button className="btn btn-primary" disabled={busy} onClick={action}>{relation==='incoming_pending'?t('accept_request'):relation==='outgoing_pending'?t('request_sent'):t('add_friend')}</button>}</div>}</div><div className="profile-stats"><div><b>{posts.length}</b><span>{t('posts')}</span></div><div><b>Pal</b></div><button className="profile-share" onClick={async()=>{if(!publicUrl){notify(t('unavailable'),'error');return;}const copied=await copyText(publicUrl);notify(copied?t('link_copied'):t('copy'),'info');}}><Copy size={14}/> {t('copy_link')}</button></div></div><div className="profile-posts"><div className="feed-section-title"><b>{t('posts')}</b></div>{posts.length?posts.map(post=><PostCard key={post.id} post={post} user={currentUser} notify={notify} openProfile={openProfile} refresh={()=>setReload(v=>v+1)}/>):<EmptyState icon={Activity} title={t('no_posts_yet')} text={t('no_posts_yet')}/>}</div></section>;
}

function SettingsView({section,setSection,profile,setProfile,refreshProfile,notify,logout,go,onAvatarUpdated}) {
  const [form,setForm]=useState({firstName:'',lastName:'',username:'',birthDate:'',gender:'prefer_not_say'});const [busy,setBusy]=useState(false);const [photo,setPhoto]=useState(null);const [favorites,setFavorites]=useState([]);const [twoFactor,setTwoFactor]=useState(!!profile.twoFactorEnabled);const [secret,setSecret]=useState(null);const [codes,setCodes]=useState([]);const [password,setPassword]=useState('');const [code,setCode]=useState('');const [language,setLang]=useState(getLanguage());const avatarRef=useRef(null);
  useEffect(()=>{if(section==='profile'){(async()=>{try{const p=await refreshProfile();setForm({firstName:p.firstName||'',lastName:p.lastName||'',username:p.username||'',birthDate:p.birthDate||'',gender:p.gender||'prefer_not_say'});}catch(e){notify(e.message,'error');}})();}},[section,refreshProfile,notify]);
  useEffect(()=>{if(section==='favorites'){(async()=>{try{const r=await socialApi.favorites();setFavorites(getArray(r,'favorites'));}catch(e){notify(e.message,'error');}})();}},[section,notify]);
  const saveProfile=async(e)=>{e.preventDefault();setBusy(true);try{const r=await profileApi.update(form);setProfile(p=>({...p,...(r.profile||form)}));notify(t('profile_saved'),'success');setSection('main');}catch(e){notify(e.message,'error');}finally{setBusy(false);}};
  const uploadAvatar=async(e)=>{try{const f=await imageToBase64(e.target.files?.[0],900,.86);if(!f)return;setBusy(true);const r=await profileApi.avatar(f.data);setProfile(p=>({...p,...(r.profile||{}),photoURL:r.photoURL||r.profile?.photoURL||`data:${f.mime};base64,${f.data}`}));setPhoto(null);onAvatarUpdated?.();notify(t('photo_saved'),'success');}catch(err){notify(err.message,'error');}finally{setBusy(false);e.target.value='';}};
  const setup2fa=async()=>{setBusy(true);try{const r=await securityApi.setup(password);setSecret({qrCode:r.qrCode,manualEntryKey:r.manualEntryKey});setCodes(r.recoveryCodes||[]);notify(r.message||t('setup_app'),'success');}catch(e){notify(e.message,'error');}finally{setBusy(false);}};
  const confirm2fa=async()=>{setBusy(true);try{const r=await securityApi.confirm(code);setTwoFactor(true);setProfile(p=>({...p,twoFactorEnabled:true}));setCodes(r.recoveryCodes||codes);setSecret(null);setCode('');notify(r.message||t('tfa_enabled'),'success');}catch(e){notify(e.message,'error');}finally{setBusy(false);}};
  const disable2fa=async()=>{setBusy(true);try{await securityApi.disable(password,code);setTwoFactor(false);setProfile(p=>({...p,twoFactorEnabled:false}));setPassword('');setCode('');notify(t('tfa_disabled'),'success');}catch(e){notify(e.message,'error');}finally{setBusy(false);}};
  const saveLanguage=async()=>{setBusy(true);try{await profileApi.update({language});setProfile(p=>({...p,language}));notify(t('language'),'success');}catch(e){notify(e.message,'error');}finally{setBusy(false);}};
  const removeFavorite=async(id)=>{try{await socialApi.favorite(id);setFavorites(p=>p.filter(x=>x.id!==id));notify(t('remove_favorite'),'success');}catch(e){notify(e.message,'error');}};
  const title={main:t('settings'),profile:t('edit_profile_title'),photo:t('profile_photo_title'),security:t('security_check'),favorites:t('my_favorites'),language:t('language')}[section]||t('settings');
  return <section className="settings-page"><div className="settings-header"><div><h1>{title}</h1></div>{section!=='main'&&<button className="btn btn-secondary" onClick={()=>setSection('main')}><ArrowLeft size={16}/> {t('back')}</button>}</div>
    {section==='main'&&<div className="settings-list"><h4>{t('sec_profile')}</h4><SettingsTile icon={Camera} title={t('lbl_picture')} desc={t('lbl_change_picture')} onClick={()=>setSection('photo')}/><SettingsTile icon={UserRound} title={t('lbl_edit_profile')} desc={t('lbl_personal')} onClick={()=>setSection('profile')}/><h4>{t('sec_security')}</h4><SettingsTile icon={ShieldCheck} title={t('lbl_2fa')} desc={t('lbl_protection')} onClick={()=>setSection('security')}/><h4>{t('sec_favorites')}</h4><SettingsTile icon={Bookmark} title={t('lbl_favorites')} desc={t('lbl_saved')} onClick={()=>setSection('favorites')}/><h4>{t('sec_language')}</h4><SettingsTile icon={Languages} title={t('language')} desc={t('lbl_app_language')} onClick={()=>setSection('language')}/><button className="btn btn-danger btn-wide" onClick={logout}><LogOut size={16}/> {t('logout')}</button></div>}
    {section==='profile'&&<form className="settings-form card" onSubmit={saveProfile}><div className="form-grid"><Field label={t('first_name')} value={form.firstName} onChange={v=>setForm(p=>({...p,firstName:v}))} required/><Field label={t('last_name')} value={form.lastName} onChange={v=>setForm(p=>({...p,lastName:v}))} required/><Field label={t('username')} value={form.username} onChange={v=>setForm(p=>({...p,username:v}))} required/><Field label={t('birth_date')} type="date" value={form.birthDate} onChange={v=>setForm(p=>({...p,birthDate:v}))}/><label className="field"><span>{t('gender')}</span><select value={form.gender} onChange={e=>setForm(p=>({...p,gender:e.target.value}))}><option value="">{t('not_set')}</option><option value="female">{t('female')}</option><option value="male">{t('male')}</option><option value="other">{t('other')}</option><option value="prefer_not_say">{t('prefer_not')}</option></select></label></div><div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy?t('please_wait'):t('save')}</button></div></form>}
    {section==='photo'&&<div className="settings-form card avatar-edit"><Avatar user={profile} size="xxl"/><h3>{t('choose_photo_title')}</h3><p>{t('webp_limit')}</p><input ref={avatarRef} hidden type="file" accept="image/*" onChange={uploadAvatar}/><button className="btn btn-primary" disabled={busy} onClick={()=>avatarRef.current?.click()}><Camera size={17}/> {busy?t('please_wait'):t('choose_photo')}</button></div>}
    {section==='security'&&<div className="settings-form card"><div className="security-status"><ShieldCheck size={25}/><div><b>{t('two_factor_title')}</b><p>{twoFactor?t('protection_on'):t('enable_hint')}</p></div><span className={`status-pill ${twoFactor?'status-on':''}`}>{twoFactor?t('protection_on'):t('st_off')}</span></div>{!twoFactor?<><Field label={t('current_password')} type="password" value={password} onChange={setPassword} required/><button className="btn btn-primary" disabled={busy||!password} onClick={setup2fa}>{t('enable_2fa')}</button>{secret&&<div className="secret-box"><h3>{t('setup_app')}</h3>{secret.qrCode&&<img className="qr-image" src={secret.qrCode.startsWith('data:')?secret.qrCode:`data:image/png;base64,${secret.qrCode}`} alt={t('qr_desc')}/>}{secret.manualEntryKey&&<p>{t('manual_key')}: <code>{secret.manualEntryKey}</code></p>}<Field label={t('six_digit')} value={code} onChange={setCode}/><button className="btn btn-primary" disabled={busy||!code} onClick={confirm2fa}>{t('confirm_activation')}</button></div>}</>:<><Field label={t('current_password')} type="password" value={password} onChange={setPassword}/><Field label={t('app_or_recovery_code')} value={code} onChange={setCode}/><button className="btn btn-danger" disabled={busy||!password||!code} onClick={disable2fa}>{t('disable_2fa')}</button></>}{codes.length>0&&<div className="recovery-codes"><b>{t('recovery_codes')}</b><p>{t('recovery_warning')}</p><div>{codes.map((c,i)=><code key={i}>{c}</code>)}</div><div className="recovery-actions"><button className="btn btn-secondary" onClick={()=>navigator.clipboard?.writeText(codes.join('\n'))}><Copy size={15}/> {t('copy_codes')}</button><button className="btn btn-secondary" onClick={()=>{const blob=new Blob([JSON.stringify({recoveryCodes:codes},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='pal-recovery-codes.json';a.click();URL.revokeObjectURL(url);}}><ExternalLink size={15}/> {t('download_json')}</button></div></div>}</div>}
    {section==='favorites'&&<div className="favorites-list">{favorites.length?favorites.map(p=><div className="favorite-item card" key={p.id}><div className="favorite-item-content"><b>{fullName(p.author||{})}</b><p>{p.text||t('post_photo')}</p>{p.photoData&&<img src={imageSource(p.photoData,p.photoMimeType)} alt="Publication"/>}</div><button className="icon-button danger-text" onClick={()=>removeFavorite(p.id)} title={t('remove_favorite')}><Bookmark size={18} fill="currentColor"/></button></div>):<EmptyState icon={Bookmark} title={t('no_favorites')} text={t('lbl_saved')}/>}</div>}
    {section==='language'&&<div className="settings-form card"><label className="field"><span>{t('choose_language_title')}</span><select value={language} onChange={e=>setLang(e.target.value)}>{Object.entries(LANGUAGES).map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label><button className="btn btn-primary" disabled={busy} onClick={saveLanguage}>{t('save')}</button></div>}
  </section>;
}

function SettingsTile({icon:Icon,title,desc,onClick}) { return <button className="settings-tile card" onClick={onClick}><span className="settings-tile-icon"><Icon size={20}/></span><span><b>{title}</b><small>{desc}</small></span><ArrowRight size={17}/></button>; }

export default App;
