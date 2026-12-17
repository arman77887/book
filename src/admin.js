
import { supabase } from './supabase.js';

const $ = selector => document.querySelector(selector);
const loginPanel = $('#loginPanel');
const dashboard = $('#dashboard');

const escapeHTML = (value = '') =>
  String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;',
    '"': '&quot;', "'": '&#39;'
  })[char]);

function status(selector, message) {
  const element = $(selector);
  if (element) element.textContent = message;
}

function showDashboard() {
  loginPanel.hidden = true;
  dashboard.hidden = false;
  loadPosts();
  loadGallery();
}

function showLogin() {
  loginPanel.hidden = false;
  dashboard.hidden = true;
}

async function checkAdmin() {
  if (!supabase) {
    status('#loginStatus', 'Supabase কনফিগার করা হয়নি।');
    return;
  }

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    showLogin();
    return;
  }

  const { data, error: adminError } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (adminError || !data) {
    await supabase.auth.signOut();
    showLogin();
    status('#loginStatus', 'এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই।');
    return;
  }

  showDashboard();
}

$('#loginForm')?.addEventListener('submit', async event => {
  event.preventDefault();

  if (!supabase) {
    status('#loginStatus', 'Supabase URL এবং public anon key সেট করুন।');
    return;
  }

  const form = new FormData(event.currentTarget);
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  status('#loginStatus', 'লগইন হচ্ছে…');

  const { error } = await supabase.auth.signInWithPassword({
    email: form.get('email'),
    password: form.get('password')
  });

  button.disabled = false;

  if (error) {
    status('#loginStatus', 'লগইন ব্যর্থ হয়েছে। তথ্য যাচাই করুন।');
    return;
  }

  await checkAdmin();
});

$('#logout')?.addEventListener('click', async () => {
  if (!supabase) return;
  await supabase.auth.signOut();
  showLogin();
});

function resetPostForm() {
  $('#postForm').reset();
  $('#postForm').elements.id.value = '';
  $('#editorHeading').textContent = 'নতুন লেখা';
  status('#postStatus', '');
}

$('#newPost')?.addEventListener('click', () => {
  resetPostForm();
  $('#postForm').scrollIntoView({ behavior: 'smooth' });
});

$('#resetPost')?.addEventListener('click', resetPostForm);

$('#postForm')?.addEventListener('submit', async event => {
  event.preventDefault();

  if (!supabase) return;

  const form = event.currentTarget;
  const values = new FormData(form);
  const id = values.get('id');

  const post = {
    title: values.get('title').trim(),
    category: values.get('category'),
    excerpt: values.get('excerpt').trim(),
    content: values.get('content').trim(),
    status: values.get('status')
  };

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  status('#postStatus', 'সংরক্ষণ হচ্ছে…');

  let result;

  if (id) {
    result = await supabase.from('posts').update(post).eq('id', id);
  } else {
    result = await supabase.from('posts').insert(post);
  }

  button.disabled = false;

  if (result.error) {
    console.error(result.error);
    status('#postStatus', 'সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।');
    return;
  }

  status('#postStatus', 'লেখা সফলভাবে সংরক্ষিত হয়েছে।');
  resetPostForm();
  loadPosts();
});

async function loadPosts() {
  if (!supabase) return;

  const container = $('#postTable');
  container.textContent = 'লোড হচ্ছে…';

  const { data, error } = await supabase
    .from('posts')
    .select('id,title,category,status,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    container.textContent = 'লেখা লোড করা যায়নি।';
    console.error(error);
    return;
  }

  if (!data?.length) {
    container.textContent = 'এখনো কোনো লেখা নেই।';
    return;
  }

  container.innerHTML = data.map(post => `
    <div class="admin-row">
      <div>
        <strong>${escapeHTML(post.title)}</strong>
        <small>${escapeHTML(post.category)} · ${escapeHTML(post.status)}</small>
      </div>
      <div class="actions">
        <button data-edit="${escapeHTML(post.id)}">Edit</button>
        <button data-delete="${escapeHTML(post.id)}" class="danger">Delete</button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-edit]').forEach(button => {
    button.addEventListener('click', () => {
      const post = data.find(item => item.id === button.dataset.edit);
      if (!post) return;

      const form = $('#postForm');
      form.elements.id.value = post.id;

      supabase.from('posts').select('id,title,category,excerpt,content,status')
        .eq('id', post.id).single().then(({ data: fullPost, error: fetchError }) => {
          if (fetchError || !fullPost) {
            status('#postStatus', 'লেখাটি লোড করা যায়নি।');
            return;
          }

          form.elements.title.value = fullPost.title;
          form.elements.category.value = fullPost.category;
          form.elements.excerpt.value = fullPost.excerpt || '';
          form.elements.content.value = fullPost.content || '';
          form.elements.status.value = fullPost.status;

          $('#editorHeading').textContent = 'লেখা সম্পাদনা';
          form.scrollIntoView({ behavior: 'smooth' });
        });
    });
  });

  container.querySelectorAll('[data-delete]').forEach(button => {
    button.addEventListener('click', async () => {
      if (!confirm('এই লেখাটি মুছে ফেলতে চান?')) return;

      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', button.dataset.delete);

      if (error) {
        alert('লেখাটি মুছে ফেলা যায়নি।');
        return;
      }

      loadPosts();
    });
  });
}

$('#galleryForm')?.addEventListener('submit', async event => {
  event.preventDefault();

  if (!supabase) return;

  const form = event.currentTarget;
  const file = form.elements.image.files[0];
  const caption = form.elements.caption.value.trim();

  if (!file) return;

  if (!file.type.startsWith('image/')) {
    status('#galleryStatus', 'শুধু ছবি আপলোড করা যাবে।');
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    status('#galleryStatus', 'ছবির আকার ৫ MB-এর কম হতে হবে।');
    return;
  }

  const button = form.querySelector('button');
  button.disabled = true;
  status('#galleryStatus', 'আপলোড হচ্ছে…');

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
  const filePath = `${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from('gallery')
    .upload(filePath, file, { upsert: false });

  if (uploadError) {
    button.disabled = false;
    status('#galleryStatus', 'ছবি আপলোড করা যায়নি।');
    console.error(uploadError);
    return;
  }

  const { data: urlData } = supabase.storage
    .from('gallery')
    .getPublicUrl(filePath);

  const { error: insertError } = await supabase.from('gallery').insert({
    image_url: urlData.publicUrl,
    caption
  });

  button.disabled = false;

  if (insertError) {
    status('#galleryStatus', 'ছবির তথ্য সংরক্ষণ করা যায়নি।');
    return;
  }

  form.reset();
  status('#galleryStatus', 'ছবি আপলোড হয়েছে।');
  loadGallery();
});

async function loadGallery() {
  if (!supabase) return;

  const container = $('#galleryAdminList');

  const { data, error } = await supabase
    .from('gallery')
    .select('id,caption,image_url,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    container.textContent = 'গ্যালারি লোড করা যায়নি।';
    return;
  }

  if (!data?.length) {
    container.textContent = 'এখনো কোনো ছবি নেই।';
    return;
  }

  container.innerHTML = data.map(item => `
    <div class="admin-row">
      <div>
        <strong>${escapeHTML(item.caption || 'ছবি')}</strong>
        <small>গ্যালারি</small>
      </div>
      <button class="danger" data-gallery-delete="${escapeHTML(item.id)}">Delete</button>
    </div>
  `).join('');

  container.querySelectorAll('[data-gallery-delete]').forEach(button => {
    button.addEventListener('click', async () => {
      if (!confirm('ছবিটি গ্যালারি থেকে মুছবেন?')) return;

      const { error } = await supabase
        .from('gallery')
        .delete()
        .eq('id', button.dataset.galleryDelete);

      if (error) {
        alert('ছবি মুছে ফেলা যায়নি।');
        return;
      }

      loadGallery();
    });
  });
}

$('#showMessages')?.addEventListener('click', async () => {
  const box = $('#messagesBox');
  box.hidden = !box.hidden;
  if (!box.hidden) await loadMessages();
});

async function loadMessages() {
  const container = $('#messageList');
  container.textContent = 'লোড হচ্ছে…';

  const { data, error } = await supabase
    .from('contact_messages')
    .select('id,name,email,message,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    container.textContent = 'বার্তা লোড করা যায়নি।';
    return;
  }

  if (!data?.length) {
    container.textContent = 'কোনো বার্তা নেই।';
    return;
  }

  container.innerHTML = data.map(item => `
    <div class="admin-row">
      <div>
        <strong>${escapeHTML(item.name)}</strong>
        <small>${escapeHTML(item.email || '')}</small>
        <p>${escapeHTML(item.message)}</p>
      </div>
      <button class="danger" data-message-delete="${escapeHTML(item.id)}">Delete</button>
    </div>
  `).join('');

  container.querySelectorAll('[data-message-delete]').forEach(button => {
    button.addEventListener('click', async () => {
      if (!confirm('বার্তাটি মুছবেন?')) return;

      const { error } = await supabase
        .from('contact_messages')
        .delete()
        .eq('id', button.dataset.messageDelete);

      if (error) {
        alert('বার্তা মুছে ফেলা যায়নি।');
        return;
      }

      loadMessages();
    });
  });
}

$('#showComments')?.addEventListener('click', async () => {
  const box = $('#commentsBox');
  box.hidden = !box.hidden;
  if (!box.hidden) await loadComments();
});

async function loadComments() {
  const container = $('#commentList');
  container.textContent = 'লোড হচ্ছে…';

  const { data, error } = await supabase
    .from('comments')
    .select('id,name,message,approved,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    container.textContent = 'মন্তব্য লোড করা যায়নি।';
    return;
  }

  if (!data?.length) {
    container.textContent = 'কোনো মন্তব্য নেই।';
    return;
  }

  container.innerHTML = data.map(item => `
    <div class="admin-row">
      <div>
        <strong>${escapeHTML(item.name)}</strong>
        <p>${escapeHTML(item.message)}</p>
        <small>${item.approved ? 'অনুমোদিত' : 'অনুমোদনের অপেক্ষায়'}</small>
      </div>
      <div class="actions">
        ${!item.approved ? `<button data-approve="${escapeHTML(item.id)}">Approve</button>` : ''}
        <button class="danger" data-comment-delete="${escapeHTML(item.id)}">Delete</button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-approve]').forEach(button => {
    button.addEventListener('click', async () => {
      const { error } = await supabase
        .from('comments')
        .update({ approved: true })
        .eq('id', button.dataset.approve);

      if (error) {
        alert('অনুমোদন করা যায়নি।');
        return;
      }

      loadComments();
    });
  });

  container.querySelectorAll('[data-comment-delete]').forEach(button => {
    button.addEventListener('click', async () => {
      if (!confirm('মন্তব্যটি মুছবেন?')) return;

      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', button.dataset.commentDelete);

      if (error) {
        alert('মন্তব্য মুছে ফেলা যায়নি।');
        return;
      }

      loadComments();
    });
  });
}

if (supabase) {
  checkAdmin();
} else {
  showLogin();
  status('#loginStatus', 'Supabase কনফিগার করা হয়নি।');
  }
