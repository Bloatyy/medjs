import { Router } from 'express';

import { adminRouter } from './admin.routes.js';
import { authRouter } from './auth.routes.js';
import { cartRouter } from './cart.routes.js';
import { checkoutRouter } from './checkout.routes.js';
import { healthRouter } from './health.routes.js';
import { medicineRouter } from './medicine.routes.js';
import { ordersRouter } from './order.routes.js';
import { pharmacistRouter } from './pharmacist.routes.js';
import { prescriptionRouter } from './prescription.routes.js';
import { reviewRouter } from './review.routes.js';
import { userRouter } from './user.routes.js';

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(medicineRouter);
apiRouter.use(authRouter);
apiRouter.use(userRouter);
apiRouter.use(adminRouter);
apiRouter.use(prescriptionRouter);
apiRouter.use(pharmacistRouter);
apiRouter.use(cartRouter);
apiRouter.use(checkoutRouter);
apiRouter.use(ordersRouter);
apiRouter.use(reviewRouter);
