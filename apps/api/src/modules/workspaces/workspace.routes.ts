import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { createWorkspaceSchema, inviteMemberSchema } from './workspace.schema';
import * as ctrl from './workspace.controller';

const router = Router();
router.use(authenticate);

router.get('/',                          ctrl.list);
router.post('/', validate(createWorkspaceSchema), ctrl.create);
router.get('/:workspaceId',             ctrl.get);
router.delete('/:workspaceId',          ctrl.deleteWorkspace);
router.post('/:workspaceId/members', validate(inviteMemberSchema), ctrl.invite);
router.delete('/:workspaceId/members/:userId', ctrl.removeMember);

export default router;
