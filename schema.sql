CREATE DATABASE IF NOT EXISTS online_job_portal
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE online_job_portal;

CREATE TABLE IF NOT EXISTS users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  user_type VARCHAR(20) NOT NULL DEFAULT 'job_seeker',
  headline VARCHAR(150),
  location VARCHAR(100),
  skills TEXT,
  bio TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS companies (
  company_id INT AUTO_INCREMENT PRIMARY KEY,
  owner_user_id INT NULL,
  company_name VARCHAR(150) NOT NULL,
  industry VARCHAR(100),
  location VARCHAR(100),
  description TEXT,
  website VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS jobs (
  job_id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  employer_id INT NOT NULL,
  job_title VARCHAR(150) NOT NULL,
  location VARCHAR(100) NOT NULL,
  salary VARCHAR(100),
  salary_min INT DEFAULT 0,
  job_type VARCHAR(50) NOT NULL,
  experience VARCHAR(100),
  skills TEXT,
  description TEXT NOT NULL,
  responsibilities TEXT,
  requirements TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'Open',
  posted_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  FOREIGN KEY (company_id) REFERENCES companies(company_id),
  FOREIGN KEY (employer_id) REFERENCES users(user_id),
  INDEX idx_jobs_location (location),
  INDEX idx_jobs_type (job_type),
  INDEX idx_jobs_posted (posted_date),
  FULLTEXT INDEX idx_jobs_search (job_title, description, skills)
);

CREATE TABLE IF NOT EXISTS applications (
  application_id INT AUTO_INCREMENT PRIMARY KEY,
  job_id INT NOT NULL,
  user_id INT NOT NULL,
  applicant_name VARCHAR(100),
  applicant_email VARCHAR(100),
  applicant_phone VARCHAR(20),
  resume VARCHAR(255),
  cover_letter TEXT,
  application_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(50) NOT NULL DEFAULT 'Pending',
  FOREIGN KEY (job_id) REFERENCES jobs(job_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_job_application (job_id, user_id)
);

CREATE TABLE IF NOT EXISTS saved_jobs (
  saved_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  job_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (job_id) REFERENCES jobs(job_id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_saved_job (user_id, job_id)
);

-- Demonstration employer account for seeded listings (real accounts are created via register.html)
INSERT INTO users (user_id, name, email, password, phone, user_type, headline, location) VALUES
(1, 'Demo Employer', 'demo-employer@example.invalid', 'NOT_A_REAL_PASSWORD', '', 'employer', 'Talent Acquisition Lead', 'Bengaluru, Karnataka')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Demo companies
INSERT INTO companies (company_id, owner_user_id, company_name, industry, location, description, website) VALUES
(1, 1, 'Nova Labs', 'Technology', 'Bengaluru, Karnataka', 'Product engineering company focused on accessible frontend interfaces.', NULL),
(2, 1, 'Orbit Systems', 'Software', 'Pune, Maharashtra', 'Enterprise software services and engineering cohort.', NULL),
(3, 1, 'Pixel & Co.', 'Technology', 'Remote', 'Digital product studio building modern web APIs and apps.', NULL),
(4, 1, 'Stackline', 'Analytics', 'Mumbai, Maharashtra', 'Data analytics and business intelligence team.', NULL),
(5, 1, 'Cloudnine Tech', 'Software', 'Hyderabad, Telangana', 'Quality engineering and automation specialists.', NULL),
(6, 1, 'Brightworks', 'Web Development', 'Pune, Maharashtra', 'Responsive websites and digital solutions for small businesses.', NULL),
(7, 1, 'BrightPath Digital', 'Design', 'Remote', 'User-centered UI/UX design and prototyping studio.', NULL),
(8, 1, 'Vertex Infotech', 'Software', 'Bengaluru, Karnataka', 'Scalable enterprise Java backend engineering.', NULL),
(9, 1, 'GrowthSpring Media', 'Marketing', 'Pune, Maharashtra', 'Digital marketing, SEO, and growth strategy agency.', NULL)
ON DUPLICATE KEY UPDATE company_name=VALUES(company_name);

INSERT INTO jobs
(job_id, company_id, employer_id, job_title, location, salary, salary_min, job_type, experience, skills, description, responsibilities, requirements, status, posted_date)
VALUES
(1, 1, 1, 'Junior Frontend Developer', 'Bengaluru, Karnataka', '₹4.5L – ₹6L', 450000, 'Full-time', 'Fresher', 'React, JavaScript, CSS', 'Build thoughtful, accessible product experiences alongside a small team that cares deeply about craft.', 'Build responsive user interfaces|Collaborate with designers and backend developers|Improve accessibility and page performance', 'HTML, CSS and JavaScript fundamentals|Basic React knowledge|Git and responsive design basics', 'Open', '2026-10-26'),
(2, 2, 1, 'Graduate Software Engineer', 'Pune, Maharashtra', '₹5L – ₹7.5L', 500000, 'Full-time', 'Fresher', 'Java, SQL, Git', 'Join our engineering cohort to ship reliable web products and learn through real ownership from day one.', 'Implement and test software features|Work with relational databases|Participate in code reviews', 'Knowledge of one programming language|Basic SQL and problem solving|Willingness to learn', 'Open', '2026-10-25'),
(3, 3, 1, 'Python Developer Intern', 'Remote', '₹15k – ₹25k/month', 180000, 'Internship', 'Fresher', 'Python, Flask, MySQL', 'Help build small backend features, connect APIs and learn how production web applications work.', 'Write Python code|Help test REST endpoints|Work with a SQL database', 'Python fundamentals|Basic HTML and SQL|Curiosity and attention to detail', 'Open', '2026-10-23'),
(4, 4, 1, 'Associate Data Analyst', 'Mumbai, Maharashtra', '₹4L – ₹5.5L', 400000, 'Full-time', '1–2 years', 'Python, SQL, Tableau', 'Help teams find the story in their data through crisp dashboards, reliable reports and practical analysis.', 'Clean and validate datasets|Create SQL queries and reports|Present insights clearly', 'Excel and SQL knowledge|Python or BI tool exposure|Analytical thinking', 'Open', '2026-10-22'),
(5, 5, 1, 'Junior QA Engineer', 'Hyderabad, Telangana', '₹3.8L – ₹5L', 380000, 'Full-time', '0–1 years', 'Selenium, Testing, Java', 'Champion quality across responsive web applications with exploratory and automated testing practices.', 'Write and execute test cases|Report and verify defects|Support regression testing', 'Software testing fundamentals|Clear bug reporting|Java or Selenium basics are helpful', 'Open', '2026-10-21'),
(6, 6, 1, 'WordPress Developer', 'Pune, Maharashtra', '₹3L – ₹4.8L', 300000, 'Contract', '1–2 years', 'HTML, CSS, WordPress', 'Create and maintain responsive websites for small businesses with a focus on performance and usability.', 'Build and update pages|Customise themes and styles|Test across screen sizes', 'HTML and CSS|WordPress familiarity|Basic SEO and performance awareness', 'Open', '2026-10-19'),
(7, 7, 1, 'UI/UX Design Intern', 'Remote', '₹15k – ₹20k/month', 180000, 'Internship', 'Fresher', 'Figma, Wireframing, Prototyping', 'Support the design team with wireframes, prototypes and user-friendly interface concepts.', 'Create wireframes|Build Figma prototypes|Apply feedback from design reviews', 'Basic Figma familiarity|Interest in user-centred design|Portfolio/class project is helpful', 'Open', '2026-10-18'),
(8, 8, 1, 'Java Backend Developer', 'Bengaluru, Karnataka', '₹8L – ₹14L', 800000, 'Full-time', '3–5 years', 'Java, Spring Boot, MySQL, REST API', 'Develop secure backend services and scalable APIs for business applications.', 'Develop Java services|Design REST APIs|Optimise SQL queries', 'Java and Spring Boot experience|Relational database knowledge|API testing', 'Open', '2026-10-16'),
(9, 9, 1, 'Digital Marketing Assistant', 'Pune, Maharashtra', '₹3L – ₹4.5L', 300000, 'Part-time', 'Fresher', 'SEO, Content, Analytics, Social Media', 'Assist with content planning, SEO research and performance reporting across digital channels.', 'Schedule content|Research keywords|Prepare campaign reports', 'Interest in digital marketing|Basic spreadsheet skills|Good writing', 'Open', '2026-10-14')
ON DUPLICATE KEY UPDATE
job_title=VALUES(job_title), company_id=VALUES(company_id), location=VALUES(location),
salary=VALUES(salary), salary_min=VALUES(salary_min), job_type=VALUES(job_type),
experience=VALUES(experience), skills=VALUES(skills), description=VALUES(description),
responsibilities=VALUES(responsibilities), requirements=VALUES(requirements),
status=VALUES(status), posted_date=VALUES(posted_date);
