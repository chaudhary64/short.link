import { redisClient } from "../../db/index.js";

const renderResetPasswordController = async (req, res) => {
  try {
    const { token } = req.params;

    const userId = await redisClient.get(`reset_token:${token}`);

    res.set("Cache-Control", "no-store");
    res.status(userId ? 200 : 400).render("forgot-password", {
      token: userId ? token : null,
      clientUrl: process.env.CLIENT_URL?.split(",")[0]?.trim().replace(/\/+$/, "") || "",
    });
  } catch (err) {
    console.error("Redis Error:", err);
    res.status(500).send("Internal server error.");
  }
};

export default renderResetPasswordController;
