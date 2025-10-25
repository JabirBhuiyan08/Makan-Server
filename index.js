const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const jwt = require("jsonwebtoken");


dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@monthlymakan.zm3hceo.mongodb.net/?retryWrites=true&w=majority&appName=monthlymakan`;
// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    const userCollection = client.db("monthlymakan").collection("user");
    const breakfastCollection = client.db("monthlymakan").collection("breakfast");
    const lunchCollection = client.db("monthlymakan").collection("lunch");
    const dinnerCollection = client.db("monthlymakan").collection("dinner");

    // JWT related API
    app.post('/jwt', async (req, res) => {
      const user = req.body;
      const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1h' })
      res.send({ token })
    })

    // middleware 
    const verifyToken = (req, res, next) => {
      console.log("inside verify token", req.headers.authorization);
      if(!req.headers.authorization){
        return res.status(401).send({error: true, message: 'unauthorized access'})
      }
      const token = req.headers.authorization.split(' ')[1];
      jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
        if(err){
          return res.status(401).send({error: true, message: 'unauthorized access'})
        }
        req.decoded = decoded;
        next();
      }
      )
    }

    const verifyAdmin = async (req, res, next) => {
      const email = req.decoded.email;
      const query = { email: email };
      const user = await userCollection.findOne(query);
      const isAdmin = user?.role === 'admin';
      if(!isAdmin){
        return res.status(403).send({error: true, message: 'forbidden message'})
      }
      next();
    }


    // user related API
 // Add this endpoint to get full user data
    // In your backend routes file
    
   // Get single user
  app.get("/user/:email", async (req, res) => {
    const email = req.params.email;
    const query = { email: email };
    const user = await userCollection.findOne(query);
    res.send(user);
  });

    app.get("/user", verifyToken, verifyAdmin, async (req, res) => {
      const result = await userCollection.find().toArray();
      res.send(result);
    });

    app.delete("/user/:id",verifyToken, verifyAdmin, async(req, res)=>{
      const id= req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await userCollection.deleteOne(query);
      res.send(result);
    })


//verify admin by email
    app.get('/users/admin/:email', verifyToken, async(req, res)=>{
      const email = req.params.email;
      if(email !== req.decoded.email){
        return res.status(403).send({message: 'Forbidden access'});
        }

      const query = {email: email};
      const user = await userCollection.findOne(query);
      let admin = false;
      if(user){
        admin = user?.role === 'admin';
      }
      res.send({ admin });      
    })


//insert user data
  app.post("/user", async (req, res) => {
  const newUser = req.body;
  console.log("Incoming user:", newUser);
  newUser.balance = 0;

  // Check if user already exists by email
  const existingUser = await userCollection.findOne({ email: newUser.email });

  if (existingUser) {
    // User already exists — don’t insert again
    return res.send({ message: "User already exists", inserted: false });
  }
  // If no existing user, insert new one
  const result = await userCollection.insertOne(newUser);
  res.send({ message: "New user inserted", inserted: true, result });
});





 // Edit user data - FIXED VERSION
app.patch("/user/:email", async (req, res) => {
  const email = req.params.email;
  const updatedUser = req.body;
  console.log("Updating user:", email, updatedUser);
  const filter = { email: email };
  const updateDoc = {
    $set: {
      name: updatedUser.name,
      phone: updatedUser.phone,
      finNric: updatedUser.finNric,
      balance: updatedUser.balance,
      role: updatedUser.role,
      balance: updatedUser.balance
      // Don't update email as it's the identifier
    },
  };
  
  try {
    const result = await userCollection.updateOne(filter, updateDoc);
    console.log("Update result:", result);
    res.send(result);
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).send({ error: "Failed to update user" });
  }
});









    //breakfast related API
    app.get("/breakfast", async (req, res)=>{
      const result = await breakfastCollection.find().toArray();
      res.send(result);
    })

    app.post("/breakfast",verifyToken, verifyAdmin, async (req, res)=>{
      const newItem = req.body;
      console.log(newItem);
      const result = await breakfastCollection.insertOne(newItem);
      res.send(result);
    })


    //launch related API
    app.get("/lunch",verifyToken, async (req, res)=>{
      const result = await lunchCollection.find().toArray();
      res.send(result);
    })
    
    app.post("/lunch",verifyToken, verifyAdmin, async (req, res)=>{
      const newItem = req.body;
      console.log(newItem);
      const result = await lunchCollection.insertOne(newItem);
      res.send(result);
    })


    //dinner related API
    app.get("/dinner",verifyToken, async (req, res)=>{
      const result = await dinnerCollection.find().toArray();
      res.send(result);
    })
    app.post("/dinner", verifyToken, verifyAdmin, async (req, res)=>{
      const newItem = req.body;
      console.log(newItem);
      const result = await dinnerCollection.insertOne(newItem);
      res.send(result);
    })



    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
