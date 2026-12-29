import nodemailer from "nodemailer";
import { getSmtpOptions } from "./settings.js";

export default nodemailer.createTransport(getSmtpOptions());
