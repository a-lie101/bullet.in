import express from 'express';
import 'dotenv/config';
import mongoose from 'mongoose';

const app = express();
app.use(express.json());
const port = 3000;

const uri = process.env.MONGODB_URI;
if (!uri) {
  throw new Error("MONGODB_URI is not set in the environment");
}


// mongoose schema that we created as mongodb is schemaless
const projectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const Project = mongoose.model('Project', projectSchema);


// mongoose schema for tickets
const ticketSchema = new mongoose.Schema({
  projectId: {type: mongoose.Schema.Types.ObjectId, required: true}, // reference, not embed
  description: {type: String},
  status: {type: String, enum: ["open", "in_progress", "closed"], default: "open"},
  createdAt: {type: Date, default: Date.now}});

const Ticket = mongoose.model('Ticket', ticketSchema);

// connect to mongodb through mongoose
mongoose.connect(uri)
  .then(() => {console.log(`Connected to mongodb`)})
  .catch((error) => { console.log("Error connecting to MongoDB:", error); })

// initial confirmation
app.get('/', (req, res) => {
  res.send('GET request to the homepage');
});

// list out all projects
app.get('/projects', async (req, res) => {
  res.json(await Project.find());
});

// create a project
app.post('/projects', async (req,res) => {
  try {
    const project = await Project.create(req.body);
    res.status(201).json(project);
  } catch (error) {
    res.status(400).json({error: "Invalid data error"});
  } 
});

// gets one project 
app.get('/projects/:id', async (req,res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    res.status(200).json(project);
} catch (error) {
    res.status(400).json({error: "Invalid project id"});
  }
});

// update one project
app.put('/projects/:id', async (req, res) => {
  try { // the {new: true} makes it return the new doc, and not the old one
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    res.status(200).json(project);
  } catch (error) {
    res.status(400).json({error: "Invalid data error"});
  }
});

// delete a project 
app.delete('/projects/:id', async (req,res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) {
      return res.status(404).json({error: "Project not found"});
    }
    res.status(204).end(); // nothing to say, its deleted
  } catch (error) {
    res.status(400).json({error: "Invalid data error"});
  }
});


// list all tickets (optionally filter by projectId)
app.get('/tickets', async (req, res) => {
  const filter = req.query.projectId ? { projectId: req.query.projectId } : {};
  res.json(await Ticket.find(filter));
});

// create a ticket
app.post('/tickets', async (req, res) => {
  try {
    const ticket = await Ticket.create(req.body);
    res.status(201).json(ticket);
  } catch (error) {
    res.status(400).json({ error: "Invalid data" });
  }
});

// get one ticket
app.get('/tickets/:id', async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    res.status(200).json(ticket);
  } catch (error) {
    res.status(400).json({ error: "Invalid ticket id" });
  }
});

// update a ticket
app.put('/tickets/:id', async (req, res) => {
  try {
    const ticket = await Ticket.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    res.status(200).json(ticket);
  } catch (error) {
    res.status(400).json({ error: "Invalid data" });
  }
});

// delete a ticket
app.delete('/tickets/:id', async (req, res) => {
  try {
    const ticket = await Ticket.findByIdAndDelete(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    res.status(204).end();
  } catch (error) {
    res.status(400).json({ error: "Invalid data" });
  }
});

app.listen(port, () => {
  console.log(`App listening on port: ${port}`);
});
