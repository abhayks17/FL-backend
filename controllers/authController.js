import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Department from "../models/Department.js";
export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: "Please provide username and password",
      });
    }

    // Find user in DB
    const user = await User.findOne({ username }).populate("department");

    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ error: "Invalid password" });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user._id,
        username: user.username,
        role: user.role,
        department: user.department?._id
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "24h",
      }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        department: user.department,
      },
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};



export const addUser = async (req, res) => {
  try {
    const { username, password, role, department } = req.body;

    if (!username || !password || !role || !department) {
      return res.status(400).json({
        error: "username, password, role, and department are required",
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ username });

    if (existingUser) {
      return res.status(400).json({
        error: "Username already exists",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      username,
      password: hashedPassword,
      role,
      department,
    });

    await newUser.save();

    res.status(201).json({
      message: "User created successfully",
      user: {
        id: newUser._id,
        username: newUser.username,
        role: newUser.role,
        department: newUser.department,
      },
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};


export const addDepartment = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        error: "Department name is required",
      });
    }

    // Check duplicate department
    const existingDept = await Department.findOne({ name });

    if (existingDept) {
      return res.status(400).json({
        error: "Department already exists",
      });
    }

    const department = new Department({
      name,
      description,
    });

    await department.save();

    res.status(201).json({
      message: "Department created successfully",
      department,
    });

  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
};