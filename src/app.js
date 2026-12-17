
import { supabase } from './supabase.js';

const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value = '') =>
  String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;',
    '"': '&quot;', "'": '&#39;'
  })[char]);

$('#year').textContent = new Date().getFullYear();

$('#menuToggle')?.addEventListener('click', () => {
  $('#mainNav')?.classList.toggle('open');
});

document.querySelectorAll('#mainNav a').forEach(link => {
  link.addEventListener('click', () => $('#mainNav')?.classList.remove('open'));
});

const modal = $('#readerModal');

function openReader(post) {
  $('#readerCategory').textContent = post.category || 'স্মৃতি';
  $('#readerTitle').textContent = post.title || '';
  $('#readerMeta').textContent = post.created_at
    ? new Date(post.created_at).toLocaleDateString('bn-BD')
    : 'স্মৃতি';
  $('#readerBody').textContent = post.content || post.excerpt || '';
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  loadComments(post.id);
  modal.dataset.postId = post.id || '';
}

function closeReader() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.querySelectorAll('[data-close]').forEach(button => {
  button.addEventListener('click', closeReader);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeReader();
});

function showEmpty(element, message) {
  if (element) element.innerHTML = `<div class="empty-state">${escapeHTML(message)}</div>`;
}

function renderChapter(post, index) {
  return `
    <article class="chapter-row" data-post="${escapeHTML(post.id)}" tabindex="0">
      <span class="chapter-num">${String(index + 1).padStart(2, '0')}</span>
      <span>
        <span class="chapter-title">${escapeHTML(post.title)}</span>
        <span class="chapter-sub">${escapeHTML(post.excerpt || 'একটি লেখা')}</span>
      </span>
      <span class="arrow">↗</span>
    </article>`;
}

function renderCaption(post) {
  return `
    <article class="writing-card" data-post="${escapeHTML(post.id)}" tabindex="0">
      <p>${escapeHTML(post.excerpt || post.content?.slice(0, 120) || post.title)}</p>
      <div class="card-foot"><span>স্মৃতি</span><span>↗ পড়ুন</span></div>
    </article>`;
}

function renderDeep(post) {
  return `
    <article class="deep-card" data-post="${escapeHTML(post.id)}" tabindex="0">
      <div class="section-kicker">DEEP WRITING</div>
      <h3>${escapeHTML(post.title)}</h3>
      <p>${escapeHTML(post.excerpt || post.content?.slice(0, 150) || '')}</p>
    </article>`;
}

async function loadPosts() {
  if (!supabase) {
    showEmpty($('#chapterList'), 'ওয়েবসাইট চালু করতে Supabase কনফিগার করতে হবে।');
    showEmpty($('#captionList'), 'Supabase সংযোগের অপেক্ষায়।');
    showEmpty($('#deepList'), 'Supabase সংযোগের অপেক্ষায়।');
    return;
  }

  const { data, error } = await supabase
    .from('posts')
    .select('id,title,category,excerpt,content,created_at')
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  if (error) {
    console.error(error);
    showEmpty($('#chapterList'), 'লেখা লোড করা যায়নি।');
    showEmpty($('#captionList'), 'লেখা লোড করা যায়নি।');
    showEmpty($('#deepList'), 'লেখা লোড করা যায়নি।');
    return;
  }

  const posts = data || [];
  const chapters = posts.filter(p => p.category === 'chapter');
  const captions = posts.filter(p => p.category === 'caption');
  const deep = posts.filter(p => p.category === 'deep');

  $('#chapterList').innerHTML = chapters.length
    ? chapters.map(renderChapter).join('')
    : '<div class="empty-state">এখনো কোনো অধ্যায় প্রকাশিত হয়নি।</div>';

  $('#captionList').innerHTML = captions.length
    ? captions.map(renderCaption).join('')
    : '<div class="empty-state">এখনো কোনো ক্যাপশন প্রকাশিত হয়নি।</div>';

  $('#deepList').innerHTML = deep.length
    ? deep.map(renderDeep).join('')
    : '<div class="empty-state">এখনো কোনো গভীর লেখা প্রকাশিত হয়নি।</div>';

  document.querySelectorAll('[data-post]').forEach(card => {
    const open = () => {
      const post = posts.find(p => p.id === card.dataset.post);
      if (post) openReader(post);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  });
}

async function loadGallery() {
  if (!supabase) {
    showEmpty($('#galleryGrid'), 'Supabase সংযোগের অপেক্ষায়।');
    return;
  }

  const { data, error } = await supabase
    .from('gallery')
    .select('id,image_url,caption,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error(error);
    showEmpty($('#galleryGrid'), 'গ্যালারি লোড করা যায়নি।');
    return;
  }

  if (!data?.length) {
    showEmpty($('#galleryGrid'), 'এখনো কোনো ছবি যোগ করা হয়নি।');
    return;
  }

  $('#galleryGrid').innerHTML = data.map(item => `
    <div class="gallery-item">
      <img src="${escapeHTML(item.image_url)}" alt="${escapeHTML(item.caption || 'স্মৃতির ছবি')}" loading="lazy">
      <span>${escapeHTML(item.caption || 'স্মৃতি')}</span>
    </div>
  `).join('');
}

async function loadComments(postId) {
  const container = $('#readerComments');
  if (!container) return;

  if (!supabase) {
    container.innerHTML = '';
    return;
  }

  const { data, error } = await supabase
    .from('comments')
    .select('id,name,message,created_at')
    .eq('post_id', postId)
    .eq('approved', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error(error);
    container.innerHTML = '<p>মন্তব্য লোড করা যায়নি।</p>';
    return;
  }

  container.innerHTML = `
    <h3>মন্তব্য (${data.length})</h3>
    <div class="comment-list">
      ${data.map(comment => `
        <div class="comment-item">
          <strong>${escapeHTML(comment.name)}</strong>
          <p>${escapeHTML(comment.message)}</p>
        </div>
      `).join('')}
    </div>
    <form class="comment-form" id="commentForm">
      <input name="name" maxlength="60" required placeholder="আপনার নাম">
      <textarea name="message" maxlength="500" required placeholder="মন্তব্য লিখুন"></textarea>
      <button class="btn btn-light" type="submit">মন্তব্য পাঠান</button>
      <p class="form-status" id="commentStatus"></p>
    </form>
  `;

  $('#commentForm').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const status = $('#commentStatus');
    const submit = form.querySelector('button');
    submit.disabled = true;
    status.textContent = 'পাঠানো হচ্ছে…';

    const values = new FormData(form);
    const { error } = await supabase.from('comments').insert({
      post_id: postId,
      name: values.get('name').trim(),
      message: values.get('message').trim()
    });

    submit.disabled = false;
    status.textContent = error
      ? 'মন্তব্য পাঠানো যায়নি। আবার চেষ্টা করুন।'
      : 'মন্তব্য জমা হয়েছে। অনুমোদনের পর দেখা যাবে।';

    if (!error) form.reset();
  });
}

$('#contactForm')?.addEventListener('submit', async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const status = $('#contactStatus');
  const submit = form.querySelector('button');

  if (!supabase) {
    status.textContent = 'যোগাযোগ ফর্ম চালু করতে Supabase সংযোগ প্রয়োজন।';
    return;
  }

  submit.disabled = true;
  status.textContent = 'বার্তা পাঠানো হচ্ছে…';

  const values = new FormData(form);
  const { error } = await supabase.from('contact_messages').insert({
    name: values.get('name').trim(),
    email: values.get('email').trim() || null,
    message: values.get('message').trim()
  });

  submit.disabled = false;
  status.textContent = error
    ? 'বার্তা পাঠানো যায়নি। আবার চেষ্টা করুন।'
    : 'আপনার বার্তা গ্রহণ করা হয়েছে। ধন্যবাদ।';

  if (!error) form.reset();
});

loadPosts();
loadGallery();
