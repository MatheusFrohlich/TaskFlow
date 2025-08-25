const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');

router.get('/', taskController.getAllTasks);
router.get('/new', taskController.showForm);
router.post('/add', taskController.createTask);
router.get('/edit/:id', taskController.showEditForm);
router.post('/update/:id', taskController.updateTask);
router.get('/delete/:id', taskController.deleteTask);

module.exports = router;
