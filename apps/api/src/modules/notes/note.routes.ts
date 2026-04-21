import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { createNoteSchema, updateNoteSchema } from './note.schema';
import * as ctrl from './note.controller';

const router = Router({ mergeParams: true });
router.use(authenticate);

router.get('/',           ctrl.list);
router.post('/', validate(createNoteSchema), ctrl.create);
router.get('/:noteId',    ctrl.get);
router.patch('/:noteId',  validate(updateNoteSchema), ctrl.update);
router.patch('/:noteId/archive', ctrl.archive);
router.delete('/:noteId', ctrl.remove);

export default router;
