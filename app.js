const STORAGE_KEY = "mungdeunMaeumReports_v1";
let selectedPhoto = "";
let activeFilter = "전체";
let toastTimer;

const demoPosts = [
  {id:"demo-1",title:"도움이 필요한 강아지를 발견했어요",type:"방치 의심",location:"인천 ○○구",date:"2026-12-18",animal:"강아지",description:"산책 중 같은 장소에 오래 머무르는 강아지를 보았다는 시연용 예시입니다. 실제 사건이 아니며 상황 확인과 관계 기관 문의가 필요합니다.",photo:"",demo:true},
  {id:"demo-2",title:"다친 것으로 보이는 고양이를 발견했어요",type:"다친 동물 발견",location:"서울 ○○구",date:"2026-12-16",animal:"고양이",description:"움직임이 불편해 보이는 고양이를 발견했다는 시연용 예시입니다. 무리하게 만지지 않고 안전한 거리에서 관찰한 뒤 도움을 요청하는 상황을 보여줍니다.",photo:"",demo:true}
];

function getPosts(){
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? [...saved, ...demoPosts] : [...demoPosts];
  } catch { return [...demoPosts]; }
}
function savePosts(posts){
  const userPosts = posts.filter(p => !p.demo);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(userPosts));
}
function showToast(message){
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>toast.classList.remove("show"),2600);
}
function go(page){
  document.querySelectorAll(".page").forEach(el=>el.classList.remove("active"));
  const target = document.getElementById(page+"Page");
  if(target) target.classList.add("active");
  document.querySelectorAll(".nav-link").forEach(el=>el.classList.toggle("active",el.dataset.page===page));
  document.getElementById("mainNav").classList.remove("open");
  window.scrollTo({top:0,behavior:"smooth"});
  if(page==="board") renderBoard();
  if(page==="map") renderMap();
  if(page==="my") renderMyReports();
  if(page==="quiz") startQuiz();
}
document.addEventListener("click", e=>{
  const nav = e.target.closest("[data-page]");
  if(nav){ e.preventDefault(); go(nav.dataset.page); }
});
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("mainNav").classList.toggle("open"));

const photoInput = document.getElementById("reportPhoto");
photoInput.addEventListener("change",()=>{
  const file = photoInput.files[0];
  if(!file){selectedPhoto="";return;}
  if(!file.type.startsWith("image/")){showToast("이미지 파일만 선택할 수 있어요.");photoInput.value="";return;}
  if(file.size>3*1024*1024){showToast("사진은 3MB 이하로 선택해 주세요.");photoInput.value="";return;}
  const reader = new FileReader();
  reader.onload = ()=>{
    selectedPhoto = reader.result;
    document.getElementById("photoPreview").innerHTML = `<img src="${selectedPhoto}" alt="첨부한 사진 미리보기">`;
  };
  reader.readAsDataURL(file);
});

document.getElementById("reportDate").value = new Date().toISOString().slice(0,10);
document.getElementById("reportForm").addEventListener("submit",e=>{
  e.preventDefault();
  if(!document.getElementById("privacyCheck").checked){showToast("개인정보 노출 여부를 확인해 주세요.");return;}
  const post = {
    id: "post-"+Date.now(),
    title: document.getElementById("reportTitle").value.trim(),
    type: document.getElementById("reportType").value,
    location: document.getElementById("reportLocation").value.trim(),
    date: document.getElementById("reportDate").value,
    animal: document.getElementById("animalType").value,
    description: document.getElementById("reportDescription").value.trim(),
    photo: selectedPhoto,
    status: "접수",
    demo:false
  };
  if(!post.title || !post.type || !post.location || !post.date || !post.description){showToast("필수 항목을 모두 입력해 주세요.");return;}
  try {
    const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    current.unshift(post);
    localStorage.setItem(STORAGE_KEY,JSON.stringify(current));
  } catch {
    showToast("저장 공간이 부족해요. 사진 용량을 줄여 다시 시도해 주세요.");
    return;
  }
  e.target.reset();
  selectedPhoto="";
  document.getElementById("photoPreview").innerHTML="";
  document.getElementById("reportDate").value=new Date().toISOString().slice(0,10);
  showToast("제보가 시연용 게시판에 등록됐어요!");
  go("board");
});

document.getElementById("filterTabs").addEventListener("click",e=>{
  const button=e.target.closest("[data-filter]");
  if(!button)return;
  activeFilter=button.dataset.filter;
  document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b===button));
  renderBoard();
});

function escapeHTML(value){
  return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function renderBoard(){
  const posts=getPosts().filter(p=>activeFilter==="전체"||p.type===activeFilter);
  document.getElementById("postCount").textContent=`총 ${posts.length}건`;
  const list=document.getElementById("postList");
  if(!posts.length){
    list.innerHTML='<div class="empty-state"><span>🐾</span><h3>아직 등록된 제보가 없어요</h3><p>첫 번째 제보를 남겨 주세요.</p><button class="btn primary" data-page="write">제보하기</button></div>';
    return;
  }
  list.innerHTML=posts.map(p=>`
    <article class="post-card" data-post-id="${escapeHTML(p.id)}" tabindex="0" role="button" aria-label="${escapeHTML(p.title)} 상세 보기">
      ${p.photo?`<img src="${p.photo}" alt="제보 첨부 사진">`:""}
      <div class="post-meta"><span class="tag">${escapeHTML(p.type)}</span><span>${escapeHTML(p.location)}</span><span>· ${escapeHTML(p.date)}</span></div>
      <h3>${escapeHTML(p.title)}</h3>
      <p>${escapeHTML(p.description)}</p>
    </article>`).join("");
  list.querySelectorAll(".post-card").forEach(card=>{
    const open=()=>showDetail(card.dataset.postId);
    card.addEventListener("click",open);
    card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open();}});
  });
}
function showDetail(id){
  const post=getPosts().find(p=>p.id===id);
  if(!post)return;
  document.getElementById("postDetail").innerHTML=`
    <div class="post-meta"><span class="tag">${escapeHTML(post.type)}</span><span>${escapeHTML(post.location)}</span><span>· ${escapeHTML(post.date)}</span></div>
    <h1>${escapeHTML(post.title)}</h1>
    <p class="post-meta">동물 종류: ${escapeHTML(post.animal)} · 처리 상태: <strong>${escapeHTML(post.status || "접수")}</strong></p>
    ${post.photo?`<img src="${post.photo}" alt="제보 첨부 사진">`:""}
    <p class="detail-description">${escapeHTML(post.description)}</p>
    <p class="demo-note">※ 이 게시글은 사용자가 입력한 내용입니다. 사실 여부가 확인된 정보가 아니며, 긴급한 상황은 공식 기관에 직접 알려 주세요.</p>
    <div class="detail-actions"><button class="btn secondary" data-page="board">게시판으로</button><button class="btn primary" data-page="info">신고·보호 안내 보기</button></div>`;
  go("detail");
}
renderBoard();


// 지역 단위 제보 지도: 실제 좌표나 상세 주소를 공개하지 않는 시연용 분포 화면
function getRegion(post){
  const raw=String(post.location||"").replace(/\s+/g,"");
  const match=raw.match(/([가-힣]+구|[가-힣]+시|[가-힣]+군|[가-힣]+동)/);
  return match?match[1]:"기타 지역";
}
function renderMap(){
  const posts=getPosts();
  const counts={}; posts.forEach(p=>{const r=getRegion(p);counts[r]=(counts[r]||0)+1;});
  const entries=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  document.getElementById("mapSummary").textContent=`현재 ${entries.length}개 지역에서 총 ${posts.length}건의 제보가 보여지고 있어요.`;
  const pins=document.getElementById("mapPins");
  const positions=[[20,24],[57,18],[73,55],[32,65],[83,28],[48,43],[15,70]];
  pins.innerHTML=entries.slice(0,7).map(([region,count],i)=>`<button class="map-pin" style="left:${positions[i][0]}%;top:${positions[i][1]}%" title="${escapeHTML(region)} 제보 ${count}건" data-region="${escapeHTML(region)}"><span>📍</span><b>${count}</b></button>`).join("");
  document.getElementById("mapRegionList").innerHTML=entries.length?entries.map(([region,count])=>`<div class="region-row"><span>📍 ${escapeHTML(region)}</span><strong>${count}건</strong></div>`).join(""):'<div class="empty-state">아직 표시할 제보가 없어요.</div>';
  pins.querySelectorAll(".map-pin").forEach(pin=>pin.addEventListener("click",()=>showToast(`${pin.dataset.region} 지역 제보 ${pin.querySelector("b").textContent}건`)));
}

function renderMyReports(){
  const mine=getPosts().filter(p=>!p.demo);
  const target=document.getElementById("myReportList");
  if(!mine.length){target.innerHTML='<div class="empty-state"><span>🐶</span><h3>아직 작성한 제보가 없어요</h3><p>도움이 필요한 동물을 발견했다면 사실을 기록해 주세요.</p><button class="btn primary" data-page="write">첫 제보 작성하기</button></div>';return;}
  target.innerHTML=mine.map(p=>`<article class="my-report-card"><div><div class="post-meta"><span class="tag">${escapeHTML(p.type)}</span><span class="status-pill">${escapeHTML(p.status||"접수")}</span><span>${escapeHTML(p.date)}</span></div><h3>${escapeHTML(p.title)}</h3><p>${escapeHTML(p.location)}</p></div><button class="delete-report" data-delete="${escapeHTML(p.id)}" aria-label="제보 삭제">삭제</button></article>`).join("");
  target.querySelectorAll("[data-delete]").forEach(btn=>btn.addEventListener("click",()=>{
    if(!confirm("이 브라우저에 저장된 제보를 삭제할까요?"))return;
    const remaining=getPosts().filter(p=>p.id!==btn.dataset.delete);savePosts(remaining);renderMyReports();showToast("제보 기록을 삭제했어요.");
  }));
}

const quizItems=[
 {q:"학대가 진행 중인 것 같고 동물의 안전이 급박하게 위험하다면?",a:["직접 다가가 상황을 막는다","안전한 곳으로 이동해 112에 신고한다","SNS에 먼저 올린다"],c:1,e:"직접 개입하거나 대치하지 말고 안전한 곳에서 경찰에 도움을 요청해요."},
 {q:"동물 보호 제보 글을 작성할 때 가장 좋은 방법은?",a:["직접 본 사실과 추측을 구분해 적기","확실하지 않아도 단정적으로 쓰기","다른 사람의 신상을 공개하기"],c:0,e:"날짜, 장소, 직접 목격한 행동 등 확인한 사실을 중심으로 작성해요."},
 {q:"사진이나 영상을 기록할 때 주의할 점은?",a:["위험해도 가까이 다가가기","사람 얼굴과 차량번호를 그대로 공개하기","안전한 거리에서 기록하고 개인정보를 가리기"],c:2,e:"촬영보다 안전이 우선이며, 게시 전 개인정보가 노출되지 않았는지 확인해요."},
 {q:"주인 없이 돌아다니는 동물을 발견했다면?",a:["무조건 집으로 데려간다","관할 지자체 등 공식 기관에 문의한다","온라인에서 주인을 추측해 공개한다"],c:1,e:"유실·유기동물은 관할 지자체나 공식 동물보호 안내를 통해 도움을 요청할 수 있어요."},
 {q:"멍든마음 웹사이트에 제보를 등록하면 실제 신고가 접수될까?",a:["네, 자동으로 접수돼요","아니요, 시연용 게시판에만 저장돼요","경찰에 바로 전달돼요"],c:1,e:"현재 멍든마음은 시연용 웹사이트예요. 실제 신고는 공식 기관에 별도로 해야 해요."}
];
let quizIndex=0,quizPoints=0,quizLocked=false;
const initialQuizHTML = document.getElementById("quizPanel").innerHTML;
function startQuiz(){
  quizIndex=0;
  quizPoints=0;
  quizLocked=false;
  const panel=document.getElementById("quizPanel");
  if(!document.getElementById("quizQuestion")){
    panel.innerHTML=initialQuizHTML;
    document.getElementById("quizNext").addEventListener("click", handleQuizNext);
  }
  renderQuiz();
}
function renderQuiz(){
 const item=quizItems[quizIndex];
 document.getElementById("quizProgress").textContent=`문제 ${quizIndex+1} / ${quizItems.length}`;
 document.getElementById("quizScore").textContent=`맞힌 문제 ${quizPoints}개`;
 document.getElementById("quizProgressBar").style.width=`${quizIndex/quizItems.length*100}%`;
 document.getElementById("quizQuestion").textContent=item.q;
 document.getElementById("quizFeedback").textContent="";
 document.getElementById("quizNext").disabled=true;
 document.getElementById("quizNext").textContent=quizIndex===quizItems.length-1?"결과 보기":"다음 문제 →";
 document.getElementById("quizAnswers").innerHTML=item.a.map((a,i)=>`<button class="quiz-answer" data-answer="${i}">${i+1}. ${escapeHTML(a)}</button>`).join("");
 document.querySelectorAll(".quiz-answer").forEach(btn=>btn.addEventListener("click",()=>{
  if(quizLocked)return;quizLocked=true;const chosen=Number(btn.dataset.answer);const correct=chosen===item.c;if(correct)quizPoints++;
  document.querySelectorAll(".quiz-answer").forEach((b,i)=>{b.disabled=true;if(i===item.c)b.classList.add("correct");else if(i===chosen)b.classList.add("wrong");});
  document.getElementById("quizFeedback").textContent=(correct?"정답이에요! ":"아쉬워요. ")+item.e;
  document.getElementById("quizScore").textContent=`맞힌 문제 ${quizPoints}개`;
  document.getElementById("quizNext").disabled=false;
 }));
}
function handleQuizNext(){
 if(!quizLocked)return;
 if(quizIndex===quizItems.length-1){
  document.getElementById("quizPanel").innerHTML=`<div class="quiz-result"><div>🐾</div><span class="eyebrow">QUIZ COMPLETE</span><h2>퀴즈 완료!</h2><strong>${quizItems.length}문제 중 ${quizPoints}문제 정답</strong><p>${quizPoints===5?"완벽해요! 동물 보호 상식을 잘 알고 있네요.":"함께 배워 가면 돼요. 보호 정보도 다시 살펴보세요."}</p><button class="btn primary" id="quizRetry">다시 풀기</button></div>`;
  document.getElementById("quizRetry").addEventListener("click",()=>startQuiz());return;
 }
 quizIndex++;quizLocked=false;renderQuiz();
}
document.getElementById("quizNext").addEventListener("click", handleQuizNext);


// ===== 임시저장 기능 =====
const DRAFT_KEY = "mungdeunMaeumDrafts_v1";
let editingDraftId = null;

function getDrafts() {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveDrafts(drafts) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
}

// 임시저장 버튼 클릭
const saveDraftBtn = document.getElementById("saveDraftBtn");
if (saveDraftBtn) {
  saveDraftBtn.addEventListener("click", () => {
    const title = document.getElementById("reportTitle").value.trim();
    const type = document.getElementById("reportType").value;
    const location = document.getElementById("reportLocation").value.trim();
    const date = document.getElementById("reportDate").value;
    const animal = document.getElementById("animalType").value;
    const description = document.getElementById("reportDescription").value.trim();

    if (!title && !description && !location && !type) {
      showToast("임시저장할 내용을 한 가지 이상 입력해 주세요.");
      return;
    }

    const drafts = getDrafts();
    const draft = {
      id: editingDraftId || "draft-" + Date.now(),
      title: title || "(제목 없음)",
      type,
      location,
      date,
      animal,
      description,
      photo: selectedPhoto,
      savedAt: new Date().toLocaleString("ko-KR")
    };

    try {
      const idx = drafts.findIndex(d => d.id === draft.id);
      if (idx >= 0) {
        drafts[idx] = draft;
      } else {
        drafts.unshift(draft);
      }
      saveDrafts(drafts);
      editingDraftId = null;
      showToast("임시저장되었어요! [나의 제보]에서 이어서 작성할 수 있어요.");
      renderDrafts();
    } catch {
      showToast("저장 공간이 부족해요. 사진 용량을 줄여 다시 시도해 주세요.");
    }
  });
}

// 나의 제보 화면에 임시저장 목록 표시
function renderDrafts() {
  const target = document.getElementById("draftList");
  if (!target) return;

  const drafts = getDrafts();
  if (!drafts.length) {
    target.innerHTML = '<div class="empty-state"><span>📝</span><h3>임시저장된 제보가 없어요</h3><p>작성 중인 제보는 [임시저장] 버튼으로 보관할 수 있어요.</p></div>';
    return;
  }

  target.innerHTML = drafts.map(d => `
    <article class="my-report-card">
      <div>
        <div class="post-meta">
          <span class="tag">${escapeHTML(d.type || "유형 미선택")}</span>
          <span class="status-pill">임시저장</span>
          <span>${escapeHTML(d.savedAt || d.date || "")}</span>
        </div>
        <h3>${escapeHTML(d.title || "(제목 없음)")}</h3>
        <p>${escapeHTML(d.location || "지역 미입력")}</p>
      </div>
      <div style="display:flex; gap:8px; align-items:center;">
        <button type="button" class="btn secondary" data-load-draft="${escapeHTML(d.id)}">이어쓰기</button>
        <button type="button" class="delete-report" data-delete-draft="${escapeHTML(d.id)}" aria-label="임시저장 삭제">삭제</button>
      </div>
    </article>
  `).join("");

  target.querySelectorAll("[data-load-draft]").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetDraft = getDrafts().find(d => d.id === btn.dataset.loadDraft);
      if (!targetDraft) return;

      editingDraftId = targetDraft.id;
      document.getElementById("reportTitle").value = targetDraft.title === "(제목 없음)" ? "" : targetDraft.title;
      document.getElementById("reportType").value = targetDraft.type || "";
      document.getElementById("reportLocation").value = targetDraft.location || "";
      document.getElementById("reportDate").value = targetDraft.date || new Date().toISOString().slice(0, 10);
      document.getElementById("animalType").value = targetDraft.animal || "강아지";
      document.getElementById("reportDescription").value = targetDraft.description || "";
      selectedPhoto = targetDraft.photo || "";
      document.getElementById("photoPreview").innerHTML = selectedPhoto
        ? `<img src="${selectedPhoto}" alt="첨부한 사진 미리보기">`
        : "";
      document.getElementById("privacyCheck").checked = false;

      go("write");
      showToast("임시저장된 내용을 불러왔어요.");
    });
  });

  target.querySelectorAll("[data-delete-draft]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!confirm("이 임시저장 글을 삭제할까요?")) return;
      const remaining = getDrafts().filter(d => d.id !== btn.dataset.deleteDraft);
      saveDrafts(remaining);
      renderDrafts();
      showToast("임시저장 기록을 삭제했어요.");
    });
  });
}

// 기존 renderMyReports 함수가 호출될 때 임시저장 목록도 같이 갱신되도록 연결
const originalRenderMyReports = renderMyReports;
renderMyReports = function() {
  renderDrafts();
  originalRenderMyReports();
};

// 임시저장된 글을 불러와 최종 등록할 때, 임시저장 목록에서 자동 삭제
document.getElementById("reportForm").addEventListener("submit", () => {
  if (editingDraftId) {
    const remaining = getDrafts().filter(d => d.id !== editingDraftId);
    saveDrafts(remaining);
    editingDraftId = null;
  }
});

// 취소 버튼이나 다른 페이지 이동 시 editingDraftId 초기화
document.querySelectorAll('#reportForm [data-page="home"]').forEach(btn => {
  btn.addEventListener("click", () => {
    editingDraftId = null;
  });
});
const originalGo = go;
go = function(page) {
  if (page !== "write") {
    editingDraftId = null;
  }
  originalGo(page);
};


// ===== 시연용 로그인·회원가입 기능 =====
const USERS_KEY = "mungdeunMaeumUsers_v1";
const SESSION_KEY = "mungdeunMaeumSession_v1";

function getUsers() {
  try {
    const saved = JSON.parse(localStorage.getItem(USERS_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}
function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}
function setCurrentUser(user) {
  if (user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
  renderAuthNav();
}
function renderAuthNav() {
  const authNav = document.getElementById("authNav");
  if (!authNav) return;
  const user = getCurrentUser();
  if (user) {
    authNav.innerHTML = `
      <span class="auth-user-pill">🐾 ${escapeHTML(user.nickname)}님</span>
      <button type="button" class="auth-logout-btn" id="logoutBtn">로그아웃</button>
    `;
    document.getElementById("logoutBtn").addEventListener("click", () => {
      setCurrentUser(null);
      showToast("로그아웃되었어요.");
      if (document.getElementById("myPage").classList.contains("active")) {
        renderMyReports();
      }
    });
  } else {
    authNav.innerHTML = `<button type="button" class="nav-link auth-btn" id="openAuthModalBtn">로그인</button>`;
    document.getElementById("openAuthModalBtn").addEventListener("click", () => openAuthModal("login"));
  }
}

const authModal = document.getElementById("authModal");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const authModalTitle = document.getElementById("authModalTitle");

function openAuthModal(tab = "login") {
  if (!authModal) return;
  authModal.classList.add("open");
  authModal.setAttribute("aria-hidden", "false");
  switchAuthTab(tab);
}
function closeAuthModal() {
  if (!authModal) return;
  authModal.classList.remove("open");
  authModal.setAttribute("aria-hidden", "true");
}
function switchAuthTab(tab) {
  document.querySelectorAll(".auth-tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.authTab === tab);
  });
  if (tab === "login") {
    loginForm.style.display = "grid";
    signupForm.style.display = "none";
    authModalTitle.textContent = "멍든마음 로그인";
  } else {
    loginForm.style.display = "none";
    signupForm.style.display = "grid";
    authModalTitle.textContent = "멍든마음 회원가입";
  }
}

document.querySelectorAll(".auth-tab").forEach(btn => {
  btn.addEventListener("click", () => switchAuthTab(btn.dataset.authTab));
});
const closeAuthModalBtn = document.getElementById("closeAuthModalBtn");
if (closeAuthModalBtn) closeAuthModalBtn.addEventListener("click", closeAuthModal);
const authModalBackdrop = document.getElementById("authModalBackdrop");
if (authModalBackdrop) authModalBackdrop.addEventListener("click", closeAuthModal);

if (signupForm) {
  signupForm.addEventListener("submit", e => {
    e.preventDefault();
    const nickname = document.getElementById("signupNickname").value.trim();
    const email = document.getElementById("signupEmail").value.trim().toLowerCase();
    const password = document.getElementById("signupPassword").value;
    if (!nickname || !email || !password) {
      showToast("모든 항목을 입력해 주세요.");
      return;
    }
    const users = getUsers();
    if (users.some(u => u.email === email)) {
      checkedEmail = "";
      setEmailStatus("이미 사용 중인 아이디예요. 다른 아이디를 입력해 주세요.", false);
      showToast("이미 가입된 이메일(아이디)이에요.");
      return;
    }
    if (checkedEmail !== email) {
      setEmailStatus("먼저 [중복 확인] 버튼을 눌러 주세요.", false);
      showToast("아이디 중복 확인을 먼저 해 주세요.");
      return;
    }
    const newUser = { email, nickname, password };
    users.push(newUser);
    saveUsers(users);
    setCurrentUser({ email, nickname });
    signupForm.reset();
    checkedEmail = "";
    setEmailStatus("", false);
    closeAuthModal();
    showToast(`${nickname}님, 환영해요!`);
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", e => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const user = getUsers().find(u => u.email === email && u.password === password);
    if (!user) {
      showToast("아이디 또는 비밀번호가 맞지 않아요.");
      return;
    }
    setCurrentUser({ email: user.email, nickname: user.nickname });
    loginForm.reset();
    closeAuthModal();
    showToast(`${user.nickname}님, 반가워요!`);
  });
}

renderAuthNav();

// ===== 아이디(이메일) 중복 확인 버튼 =====
const signupEmailInput = document.getElementById("signupEmail");
const checkEmailBtn = document.getElementById("checkEmailBtn");
const emailCheckMsg = document.getElementById("emailCheckMsg");
let checkedEmail = "";

function setEmailStatus(text, isOk) {
  if (!emailCheckMsg) return;
  emailCheckMsg.textContent = text;
  emailCheckMsg.classList.remove("ok", "error");
  if (text) emailCheckMsg.classList.add(isOk ? "ok" : "error");
}

if (signupEmailInput) {
  signupEmailInput.addEventListener("input", () => {
    checkedEmail = "";
    setEmailStatus("", false);
  });
}

if (checkEmailBtn && signupEmailInput) {
  checkEmailBtn.addEventListener("click", () => {
    const email = signupEmailInput.value.trim().toLowerCase();
    if (!email) {
      setEmailStatus("이메일 또는 아이디를 먼저 입력해 주세요.", false);
      signupEmailInput.focus();
      return;
    }
    const exists = getUsers().some(u => u.email === email);
    if (exists) {
      checkedEmail = "";
      setEmailStatus("이미 사용 중인 아이디예요. 다른 아이디를 입력해 주세요.", false);
      showToast("중복된 아이디예요.");
    } else {
      checkedEmail = email;
      setEmailStatus("사용 가능한 아이디예요!", true);
      showToast("사용 가능한 아이디예요!");
    }
  });
}


// ===== 4차 업데이트: 계정별 구분, 제보 수정, 게시판 검색·정렬, 지도→게시판 연동 =====
let editingPostId = null;
let boardSearchQuery = "";
let boardSortOrder = "latest";

const boardSearchEl = document.getElementById("boardSearch");
const boardSortEl = document.getElementById("boardSort");

if (boardSearchEl) {
  boardSearchEl.addEventListener("input", () => {
    boardSearchQuery = boardSearchEl.value.trim().toLowerCase();
    renderBoard();
  });
}
if (boardSortEl) {
  boardSortEl.addEventListener("change", () => {
    boardSortOrder = boardSortEl.value;
    renderBoard();
  });
}

// 게시판 렌더링 확장 (검색 + 정렬)
renderBoard = function() {
  let posts = getPosts().filter(p => activeFilter === "전체" || p.type === activeFilter);
  if (boardSearchQuery) {
    posts = posts.filter(p =>
      String(p.title || "").toLowerCase().includes(boardSearchQuery) ||
      String(p.location || "").toLowerCase().includes(boardSearchQuery) ||
      String(p.description || "").toLowerCase().includes(boardSearchQuery)
    );
  }
  posts.sort((a, b) => {
    const da = String(a.date || "");
    const db = String(b.date || "");
    return boardSortOrder === "oldest" ? da.localeCompare(db) : db.localeCompare(da);
  });

  document.getElementById("postCount").textContent = `총 ${posts.length}건`;
  const list = document.getElementById("postList");
  if (!posts.length) {
    list.innerHTML = '<div class="empty-state"><span>🐾</span><h3>조건에 맞는 제보가 없어요</h3><p>검색어를 지우거나 다른 유형을 선택해 보세요.</p><button class="btn primary" data-page="write">제보하기</button></div>';
    return;
  }
  list.innerHTML = posts.map(p => `
    <article class="post-card" data-post-id="${escapeHTML(p.id)}" tabindex="0" role="button" aria-label="${escapeHTML(p.title)} 상세 보기">
      ${p.photo ? `<img src="${p.photo}" alt="제보 첨부 사진">` : ""}
      <div class="post-meta"><span class="tag">${escapeHTML(p.type)}</span><span>${escapeHTML(p.location)}</span><span>· ${escapeHTML(p.date)}</span></div>
      <h3>${escapeHTML(p.title)}</h3>
      <p>${escapeHTML(p.description)}</p>
    </article>`).join("");
  list.querySelectorAll(".post-card").forEach(card => {
    const open = () => showDetail(card.dataset.postId);
    card.addEventListener("click", open);
    card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
};

// 지도 핀 클릭 → 해당 지역으로 게시판 검색 연동
const baseRenderMap = renderMap;
renderMap = function() {
  baseRenderMap();
  const pins = document.getElementById("mapPins");
  if (!pins) return;
  pins.querySelectorAll(".map-pin").forEach(pin => {
    const region = pin.dataset.region;
    const newPin = pin.cloneNode(true);
    pin.parentNode.replaceChild(newPin, pin);
    newPin.addEventListener("click", () => {
      activeFilter = "전체";
      document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b.dataset.filter === "전체"));
      boardSearchQuery = region.toLowerCase();
      if (boardSearchEl) boardSearchEl.value = region;
      go("board");
      showToast(`${region} 지역 제보를 모아 보여드릴게요.`);
    });
  });
};

// 제보 수정 기능 & 계정별 필터링
function getOwnerKey() {
  const user = (typeof getCurrentUser === "function") ? getCurrentUser() : null;
  return user ? user.email : "guest";
}

// 임시저장 목록 계정별 필터링
renderDrafts = function() {
  const target = document.getElementById("draftList");
  if (!target) return;
  const owner = getOwnerKey();
  const drafts = getDrafts().filter(d => (d.authorEmail || "guest") === owner);
  if (!drafts.length) {
    target.innerHTML = '<div class="empty-state"><span>📝</span><h3>임시저장된 제보가 없어요</h3><p>작성 중인 제보는 [임시저장] 버튼으로 보관할 수 있어요.</p></div>';
    return;
  }
  target.innerHTML = drafts.map(d => `
    <article class="my-report-card">
      <div>
        <div class="post-meta">
          <span class="tag">${escapeHTML(d.type || "유형 미선택")}</span>
          <span class="status-pill">임시저장</span>
          <span>${escapeHTML(d.savedAt || d.date || "")}</span>
        </div>
        <h3>${escapeHTML(d.title || "(제목 없음)")}</h3>
        <p>${escapeHTML(d.location || "지역 미입력")}</p>
      </div>
      <div class="my-report-actions">
        <button type="button" class="btn secondary" data-load-draft="${escapeHTML(d.id)}">이어쓰기</button>
        <button type="button" class="delete-report" data-delete-draft="${escapeHTML(d.id)}" aria-label="임시저장 삭제">삭제</button>
      </div>
    </article>
  `).join("");

  target.querySelectorAll("[data-load-draft]").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetDraft = getDrafts().find(d => d.id === btn.dataset.loadDraft);
      if (!targetDraft) return;
      editingDraftId = targetDraft.id;
      editingPostId = null;
      document.getElementById("reportTitle").value = targetDraft.title === "(제목 없음)" ? "" : targetDraft.title;
      document.getElementById("reportType").value = targetDraft.type || "";
      document.getElementById("reportLocation").value = targetDraft.location || "";
      document.getElementById("reportDate").value = targetDraft.date || new Date().toISOString().slice(0, 10);
      document.getElementById("animalType").value = targetDraft.animal || "강아지";
      document.getElementById("reportDescription").value = targetDraft.description || "";
      selectedPhoto = targetDraft.photo || "";
      document.getElementById("photoPreview").innerHTML = selectedPhoto ? `<img src="${selectedPhoto}" alt="첨부한 사진 미리보기">` : "";
      document.getElementById("privacyCheck").checked = false;
      go("write");
      showToast("임시저장된 내용을 불러왔어요.");
    });
  });

  target.querySelectorAll("[data-delete-draft]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!confirm("이 임시저장 글을 삭제할까요?")) return;
      const remaining = getDrafts().filter(d => d.id !== btn.dataset.deleteDraft);
      saveDrafts(remaining);
      renderDrafts();
      showToast("임시저장 기록을 삭제했어요.");
    });
  });
};

// 등록한 제보 목록 계정별 필터링 + 수정 버튼
renderMyReports = function() {
  renderDrafts();
  const owner = getOwnerKey();
  const mine = getPosts().filter(p => !p.demo && (p.authorEmail || "guest") === owner);
  const target = document.getElementById("myReportList");
  if (!mine.length) {
    target.innerHTML = '<div class="empty-state"><span>🐶</span><h3>아직 작성한 제보가 없어요</h3><p>도움이 필요한 동물을 발견했다면 사실을 기록해 주세요.</p><button class="btn primary" data-page="write">첫 제보 작성하기</button></div>';
    return;
  }
  target.innerHTML = mine.map(p => `
    <article class="my-report-card">
      <div>
        <div class="post-meta"><span class="tag">${escapeHTML(p.type)}</span><span class="status-pill">${escapeHTML(p.status || "접수")}</span><span>${escapeHTML(p.date)}</span></div>
        <h3>${escapeHTML(p.title)}</h3>
        <p>${escapeHTML(p.location)}</p>
      </div>
      <div class="my-report-actions">
        <button type="button" class="edit-report" data-edit="${escapeHTML(p.id)}">수정</button>
        <button type="button" class="delete-report" data-delete="${escapeHTML(p.id)}" aria-label="제보 삭제">삭제</button>
      </div>
    </article>`).join("");

  target.querySelectorAll("[data-edit]").forEach(btn => {
    btn.addEventListener("click", () => {
      const post = getPosts().find(p => p.id === btn.dataset.edit);
      if (!post) return;
      editingPostId = post.id;
      editingDraftId = null;
      document.getElementById("reportTitle").value = post.title || "";
      document.getElementById("reportType").value = post.type || "";
      document.getElementById("reportLocation").value = post.location || "";
      document.getElementById("reportDate").value = post.date || new Date().toISOString().slice(0, 10);
      document.getElementById("animalType").value = post.animal || "강아지";
      document.getElementById("reportDescription").value = post.description || "";
      selectedPhoto = post.photo || "";
      document.getElementById("photoPreview").innerHTML = selectedPhoto ? `<img src="${selectedPhoto}" alt="첨부한 사진 미리보기">` : "";
      document.getElementById("privacyCheck").checked = false;
      go("write");
      showToast("제보 내용을 수정한 뒤 등록 버튼을 눌러 주세요.");
    });
  });

  target.querySelectorAll("[data-delete]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!confirm("이 브라우저에 저장된 제보를 삭제할까요?")) return;
      const remaining = getPosts().filter(p => p.id !== btn.dataset.delete);
      savePosts(remaining);
      renderMyReports();
      showToast("제보 기록을 삭제했어요.");
    });
  });
};

// 임시저장 클릭 시 authorEmail 저장
if (typeof saveDraftBtn !== "undefined" && saveDraftBtn) {
  saveDraftBtn.addEventListener("click", () => {
    const drafts = getDrafts();
    if (drafts.length && !drafts[0].authorEmail) {
      drafts[0].authorEmail = getOwnerKey();
      saveDrafts(drafts);
    }
  });
}

// 제보 등록 시 authorEmail 저장 및 수정 모드 지원
const formEl = document.getElementById("reportForm");
if (formEl) {
  formEl.addEventListener("submit", () => {
    const owner = getOwnerKey();
    try {
      const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (editingPostId && current.length >= 2) {
        const newlyAdded = current[0];
        const oldIdx = current.findIndex((p, idx) => idx > 0 && p.id === editingPostId);
        if (oldIdx > 0) {
          newlyAdded.id = editingPostId;
          newlyAdded.authorEmail = owner;
          current.splice(oldIdx, 1);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
        }
        editingPostId = null;
      } else if (current.length) {
        current[0].authorEmail = owner;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
      }
    } catch {}
  });
}

// 페이지 이동 시 editingPostId도 초기화
const prevGo = go;
go = function(page) {
  if (page !== "write") {
    editingPostId = null;
  }
  prevGo(page);
};
renderBoard();


// ===== 5차 업데이트: 로그인해야 제보하기 이용 가능 =====
let pendingPageAfterLogin = null;

function requireLoginForWrite() {
  const user = (typeof getCurrentUser === "function") ? getCurrentUser() : null;
  if (!user) {
    pendingPageAfterLogin = "write";
    showToast("제보하기는 로그인 후 이용할 수 있어요.");
    if (typeof openAuthModal === "function") {
      openAuthModal("login");
    }
    return false;
  }
  return true;
}

// 페이지 이동 시 'write' 페이지는 로그인 확인
const prevGoBeforeLoginGate = go;
go = function(page) {
  if (page === "write" && !requireLoginForWrite()) {
    return;
  }
  prevGoBeforeLoginGate(page);
};

// 로그인·회원가입 성공 시 대기 중이던 제보하기 페이지로 자동 이동
if (typeof setCurrentUser === "function") {
  const baseSetCurrentUser = setCurrentUser;
  setCurrentUser = function(user) {
    baseSetCurrentUser(user);
    if (user && pendingPageAfterLogin === "write") {
      pendingPageAfterLogin = null;
      prevGoBeforeLoginGate("write");
    }
  };
}

// 임시저장 및 제보 등록 시에도 한 번 더 로그인 체크
const reportFormGate = document.getElementById("reportForm");
if (reportFormGate) {
  reportFormGate.addEventListener("submit", e => {
    if (!requireLoginForWrite()) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
}

const draftBtnGate = document.getElementById("saveDraftBtn");
if (draftBtnGate) {
  draftBtnGate.addEventListener("click", e => {
    if (!requireLoginForWrite()) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
}
