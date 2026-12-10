import mongoose from "mongoose";

const connectDataBase = async (dbName) => {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/", {
      dbName: dbName,
    });
    console.log("success");
  } catch (error) {
    console.error(error.message);
  }
};

export default connectDataBase;
