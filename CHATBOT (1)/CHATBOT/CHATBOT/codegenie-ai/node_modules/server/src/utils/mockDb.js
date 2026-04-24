// In-memory mock database for CodeGenie AI
// Used when MongoDB is not available

const users = [];
const projects = [];

module.exports = {
  users,
  projects,
  
  // Helper to simulate Mongoose methods if needed
  findUserByEmail: (email) => users.find(u => u.email === email),
  findUserById: (id) => users.find(u => u._id === id),
  createUser: (userData) => {
    const newUser = { 
      ...userData, 
      _id: Date.now().toString(),
      createdAt: new Date()
    };
    users.push(newUser);
    return newUser;
  },
  
  findProjectsByUser: (userId) => projects.filter(p => p.owner === userId),
  createProject: (projectData) => {
    const newProject = {
      ...projectData,
      _id: Date.now().toString(),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    projects.push(newProject);
    return newProject;
  },
  updateProject: (id, update) => {
    const idx = projects.findIndex(p => p._id === id);
    if (idx !== -1) {
      projects[idx] = { ...projects[idx], ...update, updatedAt: new Date() };
      return projects[idx];
    }
    return null;
  },

  deleteProject: (id, ownerId) => {
    const idx = projects.findIndex(p => p._id === id && p.owner === ownerId);
    if (idx === -1) return null;
    const [deleted] = projects.splice(idx, 1);
    return deleted;
  }
};
