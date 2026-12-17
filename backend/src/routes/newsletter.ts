import { Router } from 'express';
import { addSubscriber, listSubscribers } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

export const newsletterRouter = Router();

newsletterRouter.get('/', requireAdmin, async (_req, res) => {
  const subscribers = await listSubscribers();
  res.json({ subscribers, total: subscribers.length });
});

newsletterRouter.post('/', async (req, res) => {
  const email = String(req.body?.email ?? '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Vui lòng nhập địa chỉ email hợp lệ.' });
    return;
  }
  const result = await addSubscriber(email);
  res.status(result.alreadyExists ? 200 : 201).json(result);
});
