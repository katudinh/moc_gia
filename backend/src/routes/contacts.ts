import { Router } from 'express';
import { createContact, deleteContact, listContacts, updateContactStatus } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

export const contactsRouter = Router();

contactsRouter.get('/', requireAdmin, async (_req, res) => {
  const contacts = await listContacts();
  res.json({ contacts, total: contacts.length });
});

contactsRouter.post('/', async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim();
  const subject = String(req.body?.subject ?? '').trim();
  const message = String(req.body?.message ?? '').trim();

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
    res.status(400).json({ error: 'Vui lòng nhập họ tên, email hợp lệ và nội dung tối thiểu 10 ký tự.' });
    return;
  }

  const contact = await createContact({ name, email, subject, message });
  res.status(201).json({ contact });
});

contactsRouter.patch('/:id', requireAdmin, async (req, res) => {
  const status = req.body?.status === 'replied' ? 'replied' : 'unread';
  const contact = await updateContactStatus(String(req.params.id), status);
  if (!contact) {
    res.status(404).json({ error: 'Không tìm thấy tin nhắn.' });
    return;
  }
  res.json({ contact });
});

contactsRouter.delete('/:id', requireAdmin, async (req, res) => {
  const ok = await deleteContact(String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: 'Không tìm thấy tin nhắn.' });
    return;
  }
  res.json({ ok: true });
});
