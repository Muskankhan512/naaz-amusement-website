const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const uri = process.env.MONGODB_URI;
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;

if (!uri || !adminEmail || !adminPassword) {
  console.error(
    "Missing required environment variables: MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD"
  );
  process.exit(1);
}

async function run() {
  await mongoose.connect(uri);
  const hash = await bcrypt.hash(adminPassword, 10);

  const UserSchema = new mongoose.Schema(
    {
      name: String,
      email: String,
      phone: String,
      password: String,
    },
    { timestamps: true }
  );

  const User = mongoose.models.User || mongoose.model("User", UserSchema);

  const normalizedEmail = adminEmail.trim().toLowerCase();
  let admin = await User.findOne({ email: normalizedEmail });
  if (admin) {
    admin.password = hash;
    await admin.save();
    console.log("Admin password successfully updated!");
  } else {
    admin = await User.create({
      name: "Naaz Admin",
      email: normalizedEmail,
      phone: "0000000000",
      password: hash,
    });
    console.log("Admin user successfully created!");
  }
  process.exit(0);
}

run().catch((err) => {
  console.error("Error updating admin:", err instanceof Error ? err.message : err);
  process.exit(1);
});
