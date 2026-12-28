const form = document.getElementById('registrationForm');
const payButton = document.getElementById('payButton');
const formMessage = document.getElementById('formMessage');
const resultPanel = document.getElementById('resultPanel');
const recordDetails = document.getElementById('recordDetails');
const groupLink = document.getElementById('groupLink');
let currentRecord = null;
document.getElementById('year').textContent = new Date().getFullYear();

function showRecord(data) {
  currentRecord = data;
  const fields = [
    ['Student name', data.full_name],
    ['Email', data.email],
    ['Phone', data.phone],
    ['Course', data.course],
    ['Cohort', data.cohort || 'Cohort 001'],
    ['Amount paid', '₦30,000'],
    ['Payment status', 'PAID / VERIFIED'],
    ['Registration reference', data.payment_reference]
  ];
  recordDetails.innerHTML = fields.map(([k,v]) => `<p><span>${escapeHtml(k)}</span><strong>${escapeHtml(String(v || '—'))}</strong></p>`).join('');
  groupLink.href = data.group_link;
  resultPanel.classList.remove('hidden');
  resultPanel.scrollIntoView({behavior:'smooth', block:'start'});
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  payButton.disabled = true;
  payButton.textContent = 'Preparing secure checkout...';
  formMessage.textContent = '';
  const values = Object.fromEntries(new FormData(form).entries());
  try {
    const res = await fetch('/api/register', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not start registration.');
    localStorage.setItem('eds_payment_reference', data.reference);
    window.location.href = data.authorization_url;
  } catch(err) {
    formMessage.textContent = err.message;
    payButton.disabled = false;
    payButton.textContent = 'Continue to secure payment — ₦30,000';
  }
});

async function checkReference(reference, target) {
  target.textContent = 'Checking payment status...';
  try {
    const res = await fetch('/api/verify?reference=' + encodeURIComponent(reference));
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Payment is not confirmed yet.');
    target.textContent = '';
    showRecord(data.registration);
    localStorage.setItem('eds_payment_reference', reference);
  } catch(err) {
    target.textContent = err.message + ' If you have just paid, wait briefly and check again.';
  }
}
document.getElementById('lookupForm').addEventListener('submit', (e)=>{
  e.preventDefault();
  const ref = new FormData(e.currentTarget).get('reference').trim();
  checkReference(ref, document.getElementById('lookupMessage'));
});
document.getElementById('downloadPdf').addEventListener('click', ()=>{
  if (!currentRecord) return;
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFillColor(7,18,37); doc.rect(0,0,210,38,'F');
  doc.setTextColor(255,255,255); doc.setFontSize(20); doc.text('EDS ACADEMY',15,18);
  doc.setFontSize(10); doc.text('Powered by Emmanuel Digital Solutions',15,27);
  doc.setTextColor(20,30,48); doc.setFontSize(18); doc.text('STUDENT REGISTRATION RECORD',15,55);
  doc.setFontSize(11);
  const lines = [
    ['Student name',currentRecord.full_name],['Email',currentRecord.email],['Phone',currentRecord.phone],
    ['State',currentRecord.state],['Course',currentRecord.course],['Cohort','Cohort 001'],
    ['Amount paid','NGN 30,000'],['Payment status','PAID / VERIFIED'],
    ['Payment reference',currentRecord.payment_reference]
  ];
  let y=72;
  lines.forEach(([k,v])=>{doc.setFont(undefined,'bold');doc.text(k+':',15,y);doc.setFont(undefined,'normal');doc.text(String(v||'-'),65,y);y+=12;});
  doc.setDrawColor(220,170,36);doc.line(15,y+2,195,y+2);
  doc.setFontSize(9);doc.text('Keep this document as proof of your EDS Academy registration.',15,y+13);
  doc.save('EDS-Academy-Registration-'+currentRecord.payment_reference+'.pdf');
});

// Paystack redirects here with ?reference=... after checkout.
const params = new URLSearchParams(location.search);
const ref = params.get('reference') || localStorage.getItem('eds_payment_reference');
if (params.get('reference')) history.replaceState({}, '', '/');
if (ref) checkReference(ref, formMessage);
