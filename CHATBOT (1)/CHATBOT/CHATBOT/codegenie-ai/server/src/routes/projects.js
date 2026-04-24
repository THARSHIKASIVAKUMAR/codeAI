const express = require('express');
const Project = require('../models/Project');
const auth = require('../middleware/auth');
const mockDb = require('../utils/mockDb');
const router = express.Router();

// Protect all routes
router.use(auth);

// Get all projects for current user
router.get('/', async (req, res) => {
  try {
    let projects;
    if (global.isDbConnected) {
      projects = await Project.find({ owner: req.user._id });
    } else {
      projects = mockDb.findProjectsByUser(req.user._id);
    }
    
    res.json({
      status: 'success',
      results: projects.length,
      data: { projects }
    });
  } catch (err) {
    res.status(400).json({ status: 'fail', message: err.message });
  }
});

// Create new project
router.post('/', async (req, res) => {
  try {
    let newProject;
    if (global.isDbConnected) {
      newProject = await Project.create({
        ...req.body,
        owner: req.user._id
      });
    } else {
      newProject = mockDb.createProject({
        ...req.body,
        owner: req.user._id
      });
    }
    
    res.status(201).json({
      status: 'success',
      data: { project: newProject }
    });
  } catch (err) {
    res.status(400).json({ status: 'fail', message: err.message });
  }
});

// Update project
router.patch('/:id', async (req, res) => {
  try {
    let project;
    if (global.isDbConnected) {
      project = await Project.findOneAndUpdate(
        { _id: req.params.id, owner: req.user._id },
        req.body,
        { new: true, runValidators: true }
      );
    } else {
      project = mockDb.updateProject(req.params.id, req.body);
    }

    if (!project) {
      return res.status(404).json({ status: 'fail', message: 'No project found with that ID' });
    }

    res.json({ status: 'success', data: { project } });
  } catch (err) {
    res.status(400).json({ status: 'fail', message: err.message });
  }
});

// Delete project
router.delete('/:id', async (req, res) => {
  try {
    let project;
    if (global.isDbConnected) {
      project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    } else {
      project = mockDb.deleteProject(req.params.id, req.user._id);
    }

    if (!project) {
      return res.status(404).json({ status: 'fail', message: 'No project found with that ID' });
    }

    res.status(204).json({ status: 'success', data: null });
  } catch (err) {
    res.status(400).json({ status: 'fail', message: err.message });
  }
});

module.exports = router;
