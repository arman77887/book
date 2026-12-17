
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

  container.innerHTML = `
    <div class="admin-toolbar">
      <button type="button" id="addNewGalleryImage" class="btn btn-light">
        + নতুন ছবি যোগ করুন
      </button>
    </div>
  `;

  $('#addNewGalleryImage').addEventListener('click', () => {
    $('#galleryForm').reset();
    $('#galleryForm').scrollIntoView({ behavior: 'smooth' });
  });

  if (!data?.length) {
    container.innerHTML += '<p>এখনো কোনো ছবি নেই।</p>';
    return;
  }

  container.innerHTML += data.map(item => `
    <div class="admin-row">
      <div>
        <strong>${escapeHTML(item.caption || 'ছবি')}</strong>
        <small>গ্যালারি</small>
      </div>
      <div class="actions">
        <button data-gallery-edit="${escapeHTML(item.id)}">Edit</button>
        <button class="danger" data-gallery-delete="${escapeHTML(item.id)}">Delete</button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('[data-gallery-edit]').forEach(button => {
    button.addEventListener('click', async () => {
      const item = data.find(
        image => String(image.id) === button.dataset.galleryEdit
      );
      if (!item) return;

      const newCaption = prompt('নতুন ক্যাপশন লিখুন:', item.caption || '');
      if (newCaption === null) return;

      const { error } = await supabase
        .from('gallery')
        .update({ caption: newCaption.trim() })
        .eq('id', item.id);

      if (error) {
        alert('ক্যাপশন পরিবর্তন করা যায়নি।');
        return;
      }

      loadGallery();
    });
  });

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
