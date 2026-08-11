/**
 * frontend-connect.js
 * Include this file in P1.html (after main.js, before </body>) to make the
 * contact + appointment forms talk to the Node.js backend instead of PHP.
 *
 * <script src="assets/js/frontend-connect.js"></script>
 */

// Change this if your backend runs on a different port/domain
const API_BASE_URL = 'http://localhost:5000';

function handleFormSubmit(form, endpoint) {
  const loadingEl = form.querySelector('.loading');
  const errorEl = form.querySelector('.error-message');
  const sentEl = form.querySelector('.sent-message');

  form.addEventListener('submit', async function (e) {
    e.preventDefault(); // stop the old PHP form action from firing

    // reset UI
    if (loadingEl) loadingEl.style.display = 'block';
    if (errorEl) { errorEl.style.display = 'none'; errorEl.textContent = ''; }
    if (sentEl) sentEl.style.display = 'none';

    // collect form fields into a plain object
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (loadingEl) loadingEl.style.display = 'none';

      if (data.success) {
        if (sentEl) sentEl.style.display = 'block';
        form.reset();
      } else {
        if (errorEl) {
          errorEl.textContent = data.error || 'Something went wrong.';
          errorEl.style.display = 'block';
        }
      }
    } catch (err) {
      if (loadingEl) loadingEl.style.display = 'none';
      if (errorEl) {
        errorEl.textContent = 'Could not reach the server. Please try again later.';
        errorEl.style.display = 'block';
      }
      console.error(err);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const contactForm = document.querySelector('#contact form.php-email-form');
  const appointmentForm = document.querySelector('#appointment form.php-email-form');

  if (contactForm) handleFormSubmit(contactForm, '/api/contact');
  if (appointmentForm) handleFormSubmit(appointmentForm, '/api/appointment');
});