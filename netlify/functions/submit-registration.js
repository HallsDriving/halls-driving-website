const crypto = require("crypto");

exports.handler = async function (event) {
  const headers = {

    "Content-Type": "application/json",

  };

  if (event.httpMethod !== "POST") {

    return {

      statusCode: 405,

      headers,

      body: JSON.stringify({ error: "Method not allowed" }),

    };

  }

  const SUPABASE_URL = process.env.SUPABASE_URL;

  const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {

    return {

      statusCode: 500,

      headers,

      body: JSON.stringify({

        error: "Server configuration is incomplete.",

      }),

    };

  }

  try {

    const data = JSON.parse(event.body || "{}");

    const required = [

      "first_name",

      "last_name",

      "phone",

      "email",

      "course_type",

    ];

    for (const field of required) {

      if (!data[field] || String(data[field]).trim() === "") {

        return {

          statusCode: 400,

          headers,

          body: JSON.stringify({

            error: `Missing required field: ${field}`,

          }),

        };

      }

    }

    const supabaseHeaders = {

      apikey: SUPABASE_SECRET_KEY,

      Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,

      "Content-Type": "application/json",

      Prefer: "return=representation",

    };

    // Create student record

    const studentResponse = await fetch(

      `${SUPABASE_URL}/rest/v1/students`,

      {

        method: "POST",

        headers: supabaseHeaders,

        body: JSON.stringify({

          first_name: data.first_name.trim(),

          last_name: data.last_name.trim(),

          date_of_birth: data.date_of_birth || null,

          phone: data.phone.trim(),

          email: data.email.trim().toLowerCase(),

          street_address: data.street_address?.trim() || null,

          city: data.city?.trim() || null,

          state: data.state?.trim() || null,

          zip_code: data.zip_code?.trim() || null,

        }),

      }

    );

    if (!studentResponse.ok) {

      const errorText = await studentResponse.text();

      console.error("Student insert failed:", errorText);

      return {

        statusCode: 500,

        headers,

        body: JSON.stringify({

          error: "Unable to save student information.",

        }),

      };

    }

    const students = await studentResponse.json();

    const student = students[0];

    if (!student || !student.id) {

      throw new Error("Student record was created without an ID.");

    }

    const isOnline = String(data.course_type)

      .toLowerCase()

      .includes("online");

    // Create registration record

    const registrationResponse = await fetch(

      `${SUPABASE_URL}/rest/v1/registrations`,

      {

        method: "POST",

        headers: supabaseHeaders,

        body: JSON.stringify({

          student_id: student.id,

          course_type: data.course_type,

          class_date: isOnline ? null : data.class_date || null,

          court_document_number:

            data.court_document_number?.trim() || null,

          court_or_agency:

            data.court_or_agency?.trim() || null,

          county: data.county?.trim() || null,

          due_date: data.due_date || null,

          registration_status: isOnline

            ? "Awaiting Review"

            : "New Registration",

          payment_status: isOnline

            ? "Awaiting Payment"

            : "Pay Day of Class",

          notes: data.notes?.trim() || null,

        }),

      }

    );

    if (!registrationResponse.ok) {

      const errorText = await registrationResponse.text();

      console.error("Registration insert failed:", errorText);

      return {

        statusCode: 500,

        headers,

        body: JSON.stringify({

          error: "Unable to save registration.",

        }),

      };

    }

    const registrations = await registrationResponse.json();

    const registration = registrations[0];

const isOnline = String(data.course_type || "")
  .toLowerCase()
  .includes("online");

if (isOnline && registration?.id) {
  const accessToken = crypto.randomBytes(32).toString("hex");

  const accessResponse = await fetch(
    `${SUPABASE_URL}/rest/v1/online_course_access`,
    {
      method: "POST",
      headers: supabaseHeaders,
      body: JSON.stringify({
        registration_id: registration.id,
        access_token: accessToken
      })
    }
  );

  if (!accessResponse.ok) {
    console.error(
      "Online course access insert failed:",
      await accessResponse.text()
    );
  }
}

    return {

      statusCode: 200,

      headers,

      body: JSON.stringify({

        success: true,

        message: "Registration received.",

        registration_id: registration?.id || null,

      }),

    };

  } catch (error) {

    console.error("Registration function error:", error);

    return {

      statusCode: 500,

      headers,

      body: JSON.stringify({

        error:

          "Something went wrong while submitting the registration.",

      }),

    };

  }

};
