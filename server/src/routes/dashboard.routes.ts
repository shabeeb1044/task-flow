import { Router } from 'express';
import { getSummary } from '../controllers/dashboard.controller';
import { authenticate } from '../middleware/authenticate';

const dashboardRouter = Router();

dashboardRouter.use(authenticate);
dashboardRouter.get('/summary', getSummary);

export default dashboardRouter;
