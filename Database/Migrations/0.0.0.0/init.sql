--
-- PostgreSQL database dump
--

-- Dumped from database version 15.1
-- Dumped by pg_dump version 15.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: analysis; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA analysis;


-- ALTER SCHEMA analysis OWNER TO postgres;

--
-- Name: image; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA image;


-- ALTER SCHEMA image OWNER TO postgres;

--
-- Name: patient; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA patient;


-- ALTER SCHEMA patient OWNER TO postgres;

--
-- Name: process; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA process;


-- ALTER SCHEMA process OWNER TO postgres;

--
-- Name: protocol; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA protocol;


-- ALTER SCHEMA protocol OWNER TO postgres;

--
-- Name: quality_assurance; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA quality_assurance;


-- ALTER SCHEMA quality_assurance OWNER TO postgres;

--
-- Name: scan; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA scan;


-- ALTER SCHEMA scan OWNER TO postgres;

--
-- Name: storage; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA storage;


-- ALTER SCHEMA storage OWNER TO postgres;

--
-- Name: study; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA study;


-- ALTER SCHEMA study OWNER TO postgres;

--
-- Name: system; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA system;


-- ALTER SCHEMA system OWNER TO postgres;

--
-- Name: user; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA "user";


-- ALTER SCHEMA "user" OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: analysis; Type: TABLE; Schema: analysis; Owner: postgres
--

CREATE TABLE analysis.analysis (
    id uuid NOT NULL,
    type text NOT NULL,
    operator_id uuid NOT NULL
);


-- ALTER TABLE analysis.analysis OWNER TO postgres;

--
-- Name: analysis_result; Type: TABLE; Schema: analysis; Owner: postgres
--

CREATE TABLE analysis.analysis_result (
    id uuid NOT NULL,
    result jsonb NOT NULL
);


-- ALTER TABLE analysis.analysis_result OWNER TO postgres;

--
-- Name: scan_analysis; Type: TABLE; Schema: analysis; Owner: postgres
--

CREATE TABLE analysis.scan_analysis (
    analysis_id uuid NOT NULL,
    scan_id uuid NOT NULL
);


-- ALTER TABLE analysis.scan_analysis OWNER TO postgres;

--
-- Name: type; Type: TABLE; Schema: analysis; Owner: postgres
--

CREATE TABLE analysis.type (
    type text NOT NULL
);


-- ALTER TABLE analysis.type OWNER TO postgres;

--
-- Name: data_type; Type: TABLE; Schema: image; Owner: postgres
--

CREATE TABLE image.data_type (
    data_type character varying(16) NOT NULL
);


-- ALTER TABLE image.data_type OWNER TO postgres;

--
-- Name: image; Type: TABLE; Schema: image; Owner: postgres
--

CREATE TABLE image.image (
    id uuid NOT NULL,
    data_type character varying(16) NOT NULL
);


-- ALTER TABLE image.image OWNER TO postgres;

--
-- Name: image_affine; Type: TABLE; Schema: image; Owner: postgres
--

CREATE TABLE image.image_affine (
    id uuid NOT NULL,
    m11 real NOT NULL,
    m12 real NOT NULL,
    m13 real NOT NULL,
    m14 real NOT NULL,
    m21 real NOT NULL,
    m22 real NOT NULL,
    m23 real NOT NULL,
    m24 real NOT NULL,
    m31 real NOT NULL,
    m32 real NOT NULL,
    m33 real NOT NULL,
    m34 real NOT NULL,
    m41 real NOT NULL,
    m42 real NOT NULL,
    m43 real NOT NULL,
    m44 real NOT NULL
);


-- ALTER TABLE image.image_affine OWNER TO postgres;

--
-- Name: image_roi; Type: TABLE; Schema: image; Owner: postgres
--

CREATE TABLE image.image_roi (
    id uuid NOT NULL,
    roi_type text NOT NULL,
    roi jsonb NOT NULL
);


-- ALTER TABLE image.image_roi OWNER TO postgres;

--
-- Name: image_shape; Type: TABLE; Schema: image; Owner: postgres
--

CREATE TABLE image.image_shape (
    id uuid NOT NULL,
    x integer NOT NULL,
    y integer NOT NULL,
    z integer NOT NULL
);


-- ALTER TABLE image.image_shape OWNER TO postgres;

--
-- Name: roi_type; Type: TABLE; Schema: image; Owner: postgres
--

CREATE TABLE image.roi_type (
    roi_type text NOT NULL
);


-- ALTER TABLE image.roi_type OWNER TO postgres;

--
-- Name: patient; Type: TABLE; Schema: patient; Owner: postgres
--

CREATE TABLE patient.patient (
    id uuid NOT NULL,
    name text NOT NULL,
    birthday timestamp with time zone NOT NULL,
    race character varying(64) NOT NULL,
    contact_phone_number character varying(15) NOT NULL,
    address text,
    register_time timestamp with time zone DEFAULT now() NOT NULL,
    current_sex character varying(8) NOT NULL,
    current_height real NOT NULL,
    current_weight real NOT NULL
);


-- ALTER TABLE patient.patient OWNER TO postgres;

--
-- Name: race; Type: TABLE; Schema: patient; Owner: postgres
--

CREATE TABLE patient.race (
    race character varying(64) NOT NULL
);


-- ALTER TABLE patient.race OWNER TO postgres;

--
-- Name: risk_factor; Type: TABLE; Schema: patient; Owner: postgres
--

CREATE TABLE patient.risk_factor (
    id uuid NOT NULL,
    patient_id uuid NOT NULL,
    report_date timestamp with time zone NOT NULL,
    lumbar_spine_fracture boolean DEFAULT false NOT NULL,
    hip_joint_fracture boolean DEFAULT false NOT NULL,
    forearm_fracture boolean DEFAULT false NOT NULL,
    excessive_smoking boolean DEFAULT false NOT NULL,
    chronic_alcoholism boolean DEFAULT false NOT NULL,
    frequent_carbonated_drinks boolean DEFAULT false NOT NULL,
    often_stay_up_late boolean DEFAULT false NOT NULL,
    menopausal_women boolean DEFAULT false NOT NULL,
    exercise_regularly boolean DEFAULT false NOT NULL,
    long_term_coffee_intake boolean DEFAULT false NOT NULL,
    use_hormone_drugs boolean DEFAULT false NOT NULL
);


-- ALTER TABLE patient.risk_factor OWNER TO postgres;

--
-- Name: sex; Type: TABLE; Schema: patient; Owner: postgres
--

CREATE TABLE patient.sex (
    sex character varying(8) NOT NULL
);


-- ALTER TABLE patient.sex OWNER TO postgres;

--
-- Name: analysis_process; Type: TABLE; Schema: process; Owner: postgres
--

CREATE TABLE process.analysis_process (
    id uuid NOT NULL,
    analysis_id uuid NOT NULL
);


-- ALTER TABLE process.analysis_process OWNER TO postgres;

--
-- Name: process; Type: TABLE; Schema: process; Owner: postgres
--

CREATE TABLE process.process (
    id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT '2023-05-26 17:12:13.480414+08'::timestamp with time zone,
    start_time timestamp with time zone,
    end_time timestamp with time zone,
    update_time timestamp with time zone DEFAULT '2023-05-26 17:12:13.480414+08'::timestamp with time zone,
    status text,
    description text
);


-- ALTER TABLE process.process OWNER TO postgres;

--
-- Name: scan_process; Type: TABLE; Schema: process; Owner: postgres
--

CREATE TABLE process.scan_process (
    id uuid NOT NULL,
    scan_id uuid NOT NULL,
    start_prosition double precision NOT NULL,
    actual_scan_length double precision,
    result_code integer
);


-- ALTER TABLE process.scan_process OWNER TO postgres;

--
-- Name: study_process; Type: TABLE; Schema: process; Owner: postgres
--

CREATE TABLE process.study_process (
    id uuid NOT NULL,
    study_id uuid NOT NULL
);


-- ALTER TABLE process.study_process OWNER TO postgres;

--
-- Name: COLUMN study_process.id; Type: COMMENT; Schema: process; Owner: postgres
--

COMMENT ON COLUMN process.study_process.id IS 'ID';


--
-- Name: protocol; Type: TABLE; Schema: protocol; Owner: postgres
--

CREATE TABLE protocol.protocol (
    id uuid NOT NULL,
    name text NOT NULL,
    description text
);


-- ALTER TABLE protocol.protocol OWNER TO postgres;

--
-- Name: protocol_template; Type: TABLE; Schema: protocol; Owner: postgres
--

CREATE TABLE protocol.protocol_template (
    id uuid NOT NULL
);


-- ALTER TABLE protocol.protocol_template OWNER TO postgres;

--
-- Name: study_protocol; Type: TABLE; Schema: protocol; Owner: postgres
--

CREATE TABLE protocol.study_protocol (
    protocol_id uuid NOT NULL,
    study_id uuid NOT NULL,
    index integer NOT NULL
);


-- ALTER TABLE protocol.study_protocol OWNER TO postgres;

--
-- Name: COLUMN study_protocol.protocol_id; Type: COMMENT; Schema: protocol; Owner: postgres
--

COMMENT ON COLUMN protocol.study_protocol.protocol_id IS 'ProtocolId';


--
-- Name: COLUMN study_protocol.study_id; Type: COMMENT; Schema: protocol; Owner: postgres
--

COMMENT ON COLUMN protocol.study_protocol.study_id IS 'StudyId';


--
-- Name: calibration; Type: TABLE; Schema: quality_assurance; Owner: postgres
--

CREATE TABLE quality_assurance.calibration (
    id uuid NOT NULL
);


-- ALTER TABLE quality_assurance.calibration OWNER TO postgres;

--
-- Name: detector_test; Type: TABLE; Schema: quality_assurance; Owner: postgres
--

CREATE TABLE quality_assurance.detector_test (
    id uuid NOT NULL
);


-- ALTER TABLE quality_assurance.detector_test OWNER TO postgres;

--
-- Name: initial_test; Type: TABLE; Schema: quality_assurance; Owner: postgres
--

CREATE TABLE quality_assurance.initial_test (
    id uuid NOT NULL
);


-- ALTER TABLE quality_assurance.initial_test OWNER TO postgres;

--
-- Name: TABLE initial_test; Type: COMMENT; Schema: quality_assurance; Owner: postgres
--

COMMENT ON TABLE quality_assurance.initial_test IS 'initial test data';


--
-- Name: mechanic_test; Type: TABLE; Schema: quality_assurance; Owner: postgres
--

CREATE TABLE quality_assurance.mechanic_test (
    id uuid NOT NULL
);


-- ALTER TABLE quality_assurance.mechanic_test OWNER TO postgres;

--
-- Name: model; Type: TABLE; Schema: quality_assurance; Owner: postgres
--

CREATE TABLE quality_assurance.model (
    id uuid NOT NULL
);


-- ALTER TABLE quality_assurance.model OWNER TO postgres;

--
-- Name: quality_assurance; Type: TABLE; Schema: quality_assurance; Owner: postgres
--

CREATE TABLE quality_assurance.quality_assurance (
    id uuid NOT NULL,
    state text NOT NULL
);


-- ALTER TABLE quality_assurance.quality_assurance OWNER TO postgres;

--
-- Name: report; Type: TABLE; Schema: quality_assurance; Owner: postgres
--

CREATE TABLE quality_assurance.report (
    id uuid NOT NULL
);


-- ALTER TABLE quality_assurance.report OWNER TO postgres;

--
-- Name: result; Type: TABLE; Schema: quality_assurance; Owner: postgres
--

CREATE TABLE quality_assurance.result (
    id uuid NOT NULL
);


-- ALTER TABLE quality_assurance.result OWNER TO postgres;

--
-- Name: water_model_measurement; Type: TABLE; Schema: quality_assurance; Owner: postgres
--

CREATE TABLE quality_assurance.water_model_measurement (
    id uuid NOT NULL
);


-- ALTER TABLE quality_assurance.water_model_measurement OWNER TO postgres;

--
-- Name: protocol_scan; Type: TABLE; Schema: scan; Owner: postgres
--

CREATE TABLE scan.protocol_scan (
    scan_id uuid NOT NULL,
    protocol_id uuid NOT NULL,
    index integer NOT NULL
);


-- ALTER TABLE scan.protocol_scan OWNER TO postgres;

--
-- Name: result_energy_image; Type: TABLE; Schema: scan; Owner: postgres
--

CREATE TABLE scan.result_energy_image (
    id uuid NOT NULL,
    high_energy_image_id uuid NOT NULL,
    low_energy_image_id uuid NOT NULL
);


-- ALTER TABLE scan.result_energy_image OWNER TO postgres;

--
-- Name: COLUMN result_energy_image.id; Type: COMMENT; Schema: scan; Owner: postgres
--

COMMENT ON COLUMN scan.result_energy_image.id IS 'ID';


--
-- Name: scan; Type: TABLE; Schema: scan; Owner: postgres
--

CREATE TABLE scan.scan (
    id uuid NOT NULL,
    name text NOT NULL,
    description text,
    scan_type text NOT NULL,
    scan_length_mm double precision NOT NULL,
    scan_width_mm double precision NOT NULL,
    final_scan_mode_id uuid,
    table_start_position double precision,
    arm_start_position double precision
);


-- ALTER TABLE scan.scan OWNER TO postgres;

--
-- Name: scan_mode; Type: TABLE; Schema: scan; Owner: postgres
--

CREATE TABLE scan.scan_mode (
    id uuid NOT NULL,
    tube_voltage_kv double precision NOT NULL,
    tube_current_ma double precision NOT NULL,
    name text NOT NULL,
    description text
);


-- ALTER TABLE scan.scan_mode OWNER TO postgres;

--
-- Name: COLUMN scan_mode.id; Type: COMMENT; Schema: scan; Owner: postgres
--

COMMENT ON COLUMN scan.scan_mode.id IS 'ID';


--
-- Name: scan_result; Type: TABLE; Schema: scan; Owner: postgres
--

CREATE TABLE scan.scan_result (
    id uuid NOT NULL,
    raw_data_blob_id uuid NOT NULL,
    result_energy_image_id uuid
);


-- ALTER TABLE scan.scan_result OWNER TO postgres;

--
-- Name: scan_scan_mode; Type: TABLE; Schema: scan; Owner: postgres
--

CREATE TABLE scan.scan_scan_mode (
    scan_mode_id uuid NOT NULL,
    scan_id uuid NOT NULL
);


-- ALTER TABLE scan.scan_scan_mode OWNER TO postgres;

--
-- Name: type; Type: TABLE; Schema: scan; Owner: postgres
--

CREATE TABLE scan.type (
    type text NOT NULL,
    description text
);


ALTER TABLE scan.type OWNER TO postgres;

--
-- Name: blob; Type: TABLE; Schema: storage; Owner: postgres
--

CREATE TABLE storage.blob (
    id uuid NOT NULL,
    storage_location text NOT NULL,
    blob_type character varying(32) NOT NULL,
    created_at timestamp with time zone DEFAULT '2023-05-26 17:12:13.480414+08'::timestamp with time zone,
    description text
);


ALTER TABLE storage.blob OWNER TO postgres;

--
-- Name: blob_type; Type: TABLE; Schema: storage; Owner: postgres
--

CREATE TABLE storage.blob_type (
    type character varying(32) NOT NULL
);


ALTER TABLE storage.blob_type OWNER TO postgres;

--
-- Name: study; Type: TABLE; Schema: study; Owner: postgres
--

CREATE TABLE study.study (
    id uuid NOT NULL,
    patient_id uuid NOT NULL,
    patient_sex character varying(8) NOT NULL,
    patient_high real NOT NULL,
    patient_weight real NOT NULL,
    operator_id uuid NOT NULL,
    requesting_doctor_id uuid,
    requesting_department_id uuid,
    risk_factor_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    patient_age smallint NOT NULL
);


ALTER TABLE study.study OWNER TO postgres;

--
-- Name: templates; Type: TABLE; Schema: study; Owner: postgres
--

CREATE TABLE study.templates (
    id uuid NOT NULL
);


ALTER TABLE study.templates OWNER TO postgres;

--
-- Name: COLUMN templates.id; Type: COMMENT; Schema: study; Owner: postgres
--

COMMENT ON COLUMN study.templates.id IS 'ID';


--
-- Name: analyse_result_setting; Type: TABLE; Schema: system; Owner: postgres
--

CREATE TABLE system.analyse_result_setting (
    id uuid NOT NULL
);


ALTER TABLE system.analyse_result_setting OWNER TO postgres;

--
-- Name: available_language; Type: TABLE; Schema: system; Owner: postgres
--

CREATE TABLE system.available_language (
    language text NOT NULL
);


ALTER TABLE system.available_language OWNER TO postgres;

--
-- Name: default_setting; Type: TABLE; Schema: system; Owner: postgres
--

CREATE TABLE system.default_setting (
    id uuid NOT NULL,
    language text DEFAULT '中文'::text NOT NULL
);


ALTER TABLE system.default_setting OWNER TO postgres;

--
-- Name: dicom_setting; Type: TABLE; Schema: system; Owner: postgres
--

CREATE TABLE system.dicom_setting (
    id uuid NOT NULL
);


ALTER TABLE system.dicom_setting OWNER TO postgres;

--
-- Name: his_setting; Type: TABLE; Schema: system; Owner: postgres
--

CREATE TABLE system.his_setting (
    id uuid NOT NULL
);


ALTER TABLE system.his_setting OWNER TO postgres;

--
-- Name: info; Type: TABLE; Schema: system; Owner: postgres
--

CREATE TABLE system.info (
    device_name text NOT NULL,
    device_model_number text NOT NULL,
    system_version text NOT NULL
);


ALTER TABLE system.info OWNER TO postgres;

--
-- Name: report_template_setting; Type: TABLE; Schema: system; Owner: postgres
--

CREATE TABLE system.report_template_setting (
    id uuid NOT NULL
);


ALTER TABLE system.report_template_setting OWNER TO postgres;

--
-- Name: setting; Type: TABLE; Schema: system; Owner: postgres
--

CREATE TABLE system.setting (
    id uuid NOT NULL
);


ALTER TABLE system.setting OWNER TO postgres;

--
-- Name: department; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".department (
    id uuid NOT NULL,
    name text NOT NULL
);


ALTER TABLE "user".department OWNER TO postgres;

--
-- Name: doctor; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".doctor (
    id uuid NOT NULL
);


ALTER TABLE "user".doctor OWNER TO postgres;

--
-- Name: identity_role; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".identity_role (
    id uuid NOT NULL,
    name text NOT NULL,
    "normalized_name " text NOT NULL
);


ALTER TABLE "user".identity_role OWNER TO postgres;

--
-- Name: COLUMN identity_role.id; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_role.id IS 'ID';


--
-- Name: COLUMN identity_role.name; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_role.name IS 'Name';


--
-- Name: COLUMN identity_role."normalized_name "; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_role."normalized_name " IS 'NormalizedName ';


--
-- Name: identity_role_claim; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".identity_role_claim (
    id integer NOT NULL,
    role_id uuid NOT NULL,
    claim_type text NOT NULL,
    claim_value text NOT NULL
);


ALTER TABLE "user".identity_role_claim OWNER TO postgres;

--
-- Name: COLUMN identity_role_claim.id; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_role_claim.id IS 'ID';


--
-- Name: COLUMN identity_role_claim.role_id; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_role_claim.role_id IS 'RoleId';


--
-- Name: COLUMN identity_role_claim.claim_type; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_role_claim.claim_type IS 'ClaimType';


--
-- Name: COLUMN identity_role_claim.claim_value; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_role_claim.claim_value IS 'ClaimValue';


--
-- Name: identity_user; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".identity_user (
    id uuid NOT NULL,
    user_name text NOT NULL,
    normalized_user_name text NOT NULL,
    password_hash text NOT NULL,
    security_stamp text NOT NULL,
    concurrency_stamp text NOT NULL,
    lockout_end timestamp with time zone,
    lockout_enabled boolean NOT NULL,
    access_failed_count smallint NOT NULL
);


ALTER TABLE "user".identity_user OWNER TO postgres;

--
-- Name: COLUMN identity_user.id; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_user.id IS 'ID';


--
-- Name: identity_user_claim; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".identity_user_claim (
    id integer NOT NULL,
    user_id uuid NOT NULL,
    claim_type text NOT NULL,
    claim_value text NOT NULL
);


ALTER TABLE "user".identity_user_claim OWNER TO postgres;

--
-- Name: COLUMN identity_user_claim.id; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_user_claim.id IS 'ID';


--
-- Name: identity_user_login; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".identity_user_login (
    user_id uuid NOT NULL,
    login_provider text NOT NULL,
    provider_key text NOT NULL,
    provider_display_name text NOT NULL
);


ALTER TABLE "user".identity_user_login OWNER TO postgres;

--
-- Name: COLUMN identity_user_login.user_id; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_user_login.user_id IS 'ID';


--
-- Name: identity_user_role; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".identity_user_role (
    user_id uuid NOT NULL,
    role_id uuid NOT NULL
);


ALTER TABLE "user".identity_user_role OWNER TO postgres;

--
-- Name: COLUMN identity_user_role.user_id; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_user_role.user_id IS 'ID';


--
-- Name: identity_user_token; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".identity_user_token (
    user_id uuid NOT NULL,
    login_provider text NOT NULL,
    name text NOT NULL,
    value text NOT NULL
);


ALTER TABLE "user".identity_user_token OWNER TO postgres;

--
-- Name: COLUMN identity_user_token.user_id; Type: COMMENT; Schema: user; Owner: postgres
--

COMMENT ON COLUMN "user".identity_user_token.user_id IS 'ID';


--
-- Name: operator; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".operator (
    operator_id uuid NOT NULL,
    user_id uuid
);


ALTER TABLE "user".operator OWNER TO postgres;

--
-- Name: worker; Type: TABLE; Schema: user; Owner: postgres
--

CREATE TABLE "user".worker (
    id uuid NOT NULL,
    work_id text NOT NULL,
    name text NOT NULL,
    detail text
);


ALTER TABLE "user".worker OWNER TO postgres;

--
-- Name: analysis analysis_pkey; Type: CONSTRAINT; Schema: analysis; Owner: postgres
--

ALTER TABLE ONLY analysis.analysis
    ADD CONSTRAINT analysis_pkey PRIMARY KEY (id);


--
-- Name: scan_analysis scan_analysis_pkey; Type: CONSTRAINT; Schema: analysis; Owner: postgres
--

ALTER TABLE ONLY analysis.scan_analysis
    ADD CONSTRAINT scan_analysis_pkey PRIMARY KEY (analysis_id);


--
-- Name: type type_pkey; Type: CONSTRAINT; Schema: analysis; Owner: postgres
--

ALTER TABLE ONLY analysis.type
    ADD CONSTRAINT type_pkey PRIMARY KEY (type);


--
-- Name: data_type data_type_pkey; Type: CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.data_type
    ADD CONSTRAINT data_type_pkey PRIMARY KEY (data_type);


--
-- Name: image_affine image_affine_pkey; Type: CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.image_affine
    ADD CONSTRAINT image_affine_pkey PRIMARY KEY (id);


--
-- Name: image image_pkey; Type: CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.image
    ADD CONSTRAINT image_pkey PRIMARY KEY (id);


--
-- Name: image_roi image_roi_pkey; Type: CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.image_roi
    ADD CONSTRAINT image_roi_pkey PRIMARY KEY (id);


--
-- Name: image_shape image_shape_pkey; Type: CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.image_shape
    ADD CONSTRAINT image_shape_pkey PRIMARY KEY (id);


--
-- Name: roi_type roi_type_pkey; Type: CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.roi_type
    ADD CONSTRAINT roi_type_pkey PRIMARY KEY (roi_type);


--
-- Name: patient patient_pkey; Type: CONSTRAINT; Schema: patient; Owner: postgres
--

ALTER TABLE ONLY patient.patient
    ADD CONSTRAINT patient_pkey PRIMARY KEY (id);


--
-- Name: race race_pkey; Type: CONSTRAINT; Schema: patient; Owner: postgres
--

ALTER TABLE ONLY patient.race
    ADD CONSTRAINT race_pkey PRIMARY KEY (race);


--
-- Name: risk_factor risk_factor_pkey; Type: CONSTRAINT; Schema: patient; Owner: postgres
--

ALTER TABLE ONLY patient.risk_factor
    ADD CONSTRAINT risk_factor_pkey PRIMARY KEY (id);


--
-- Name: sex sex_pkey; Type: CONSTRAINT; Schema: patient; Owner: postgres
--

ALTER TABLE ONLY patient.sex
    ADD CONSTRAINT sex_pkey PRIMARY KEY (sex);


--
-- Name: analysis_process analysis_process_pkey; Type: CONSTRAINT; Schema: process; Owner: postgres
--

ALTER TABLE ONLY process.analysis_process
    ADD CONSTRAINT analysis_process_pkey PRIMARY KEY (id);


--
-- Name: process process_pkey; Type: CONSTRAINT; Schema: process; Owner: postgres
--

ALTER TABLE ONLY process.process
    ADD CONSTRAINT process_pkey PRIMARY KEY (id);


--
-- Name: scan_process scan_process_pkey; Type: CONSTRAINT; Schema: process; Owner: postgres
--

ALTER TABLE ONLY process.scan_process
    ADD CONSTRAINT scan_process_pkey PRIMARY KEY (id);


--
-- Name: study_process study_process_pkey; Type: CONSTRAINT; Schema: process; Owner: postgres
--

ALTER TABLE ONLY process.study_process
    ADD CONSTRAINT study_process_pkey PRIMARY KEY (id);


--
-- Name: protocol protocol_pkey; Type: CONSTRAINT; Schema: protocol; Owner: postgres
--

ALTER TABLE ONLY protocol.protocol
    ADD CONSTRAINT protocol_pkey PRIMARY KEY (id);


--
-- Name: protocol_template protocol_template_pkey; Type: CONSTRAINT; Schema: protocol; Owner: postgres
--

ALTER TABLE ONLY protocol.protocol_template
    ADD CONSTRAINT protocol_template_pkey PRIMARY KEY (id);


--
-- Name: study_protocol study_protocol_pkey; Type: CONSTRAINT; Schema: protocol; Owner: postgres
--

ALTER TABLE ONLY protocol.study_protocol
    ADD CONSTRAINT study_protocol_pkey PRIMARY KEY (protocol_id);


--
-- Name: calibration calibration_pkey; Type: CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.calibration
    ADD CONSTRAINT calibration_pkey PRIMARY KEY (id);


--
-- Name: detector_test detector_test_pkey; Type: CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.detector_test
    ADD CONSTRAINT detector_test_pkey PRIMARY KEY (id);


--
-- Name: initial_test initial_test_pkey; Type: CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.initial_test
    ADD CONSTRAINT initial_test_pkey PRIMARY KEY (id);


--
-- Name: mechanic_test mechanic_test_pkey; Type: CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.mechanic_test
    ADD CONSTRAINT mechanic_test_pkey PRIMARY KEY (id);


--
-- Name: model model_pkey; Type: CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.model
    ADD CONSTRAINT model_pkey PRIMARY KEY (id);


--
-- Name: quality_assurance quality_assurance_pkey; Type: CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.quality_assurance
    ADD CONSTRAINT quality_assurance_pkey PRIMARY KEY (id);


--
-- Name: report report_pkey; Type: CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.report
    ADD CONSTRAINT report_pkey PRIMARY KEY (id);


--
-- Name: result result_pkey; Type: CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.result
    ADD CONSTRAINT result_pkey PRIMARY KEY (id);


--
-- Name: water_model_measurement water_model_measurement_pkey; Type: CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.water_model_measurement
    ADD CONSTRAINT water_model_measurement_pkey PRIMARY KEY (id);


--
-- Name: protocol_scan protocol_scan_pkey; Type: CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.protocol_scan
    ADD CONSTRAINT protocol_scan_pkey PRIMARY KEY (scan_id);


--
-- Name: result_energy_image result_energy_image_pkey; Type: CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.result_energy_image
    ADD CONSTRAINT result_energy_image_pkey PRIMARY KEY (id);


--
-- Name: scan_mode scan_param_template_pkey; Type: CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.scan_mode
    ADD CONSTRAINT scan_param_template_pkey PRIMARY KEY (id);


--
-- Name: scan scan_pkey; Type: CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.scan
    ADD CONSTRAINT scan_pkey PRIMARY KEY (id);


--
-- Name: scan_result scan_result_pkey; Type: CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.scan_result
    ADD CONSTRAINT scan_result_pkey PRIMARY KEY (id);


--
-- Name: scan_scan_mode scan_scan_mode_pkey; Type: CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.scan_scan_mode
    ADD CONSTRAINT scan_scan_mode_pkey PRIMARY KEY (scan_mode_id);


--
-- Name: type type_pkey; Type: CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.type
    ADD CONSTRAINT type_pkey PRIMARY KEY (type);


--
-- Name: blob blob_pkey; Type: CONSTRAINT; Schema: storage; Owner: postgres
--

ALTER TABLE ONLY storage.blob
    ADD CONSTRAINT blob_pkey PRIMARY KEY (id);


--
-- Name: blob_type blob_type_pkey; Type: CONSTRAINT; Schema: storage; Owner: postgres
--

ALTER TABLE ONLY storage.blob_type
    ADD CONSTRAINT blob_type_pkey PRIMARY KEY (type);


--
-- Name: study study_pkey; Type: CONSTRAINT; Schema: study; Owner: postgres
--

ALTER TABLE ONLY study.study
    ADD CONSTRAINT study_pkey PRIMARY KEY (id);


--
-- Name: templates templates_pkey; Type: CONSTRAINT; Schema: study; Owner: postgres
--

ALTER TABLE ONLY study.templates
    ADD CONSTRAINT templates_pkey PRIMARY KEY (id);


--
-- Name: analyse_result_setting analyse_result_setting_pkey; Type: CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.analyse_result_setting
    ADD CONSTRAINT analyse_result_setting_pkey PRIMARY KEY (id);


--
-- Name: available_language available_language_pkey; Type: CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.available_language
    ADD CONSTRAINT available_language_pkey PRIMARY KEY (language);


--
-- Name: default_setting default_setting_pkey; Type: CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.default_setting
    ADD CONSTRAINT default_setting_pkey PRIMARY KEY (id);


--
-- Name: dicom_setting dicom_setting_pkey; Type: CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.dicom_setting
    ADD CONSTRAINT dicom_setting_pkey PRIMARY KEY (id);


--
-- Name: his_setting his_setting_pkey; Type: CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.his_setting
    ADD CONSTRAINT his_setting_pkey PRIMARY KEY (id);


--
-- Name: info info_pkey; Type: CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.info
    ADD CONSTRAINT info_pkey PRIMARY KEY (device_name);


--
-- Name: report_template_setting report_template_setting_pkey; Type: CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.report_template_setting
    ADD CONSTRAINT report_template_setting_pkey PRIMARY KEY (id);


--
-- Name: setting setting_pkey; Type: CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.setting
    ADD CONSTRAINT setting_pkey PRIMARY KEY (id);


--
-- Name: department department_pkey; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".department
    ADD CONSTRAINT department_pkey PRIMARY KEY (id);


--
-- Name: doctor doctor_pkey; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".doctor
    ADD CONSTRAINT doctor_pkey PRIMARY KEY (id);


--
-- Name: identity_role_claim identity_role_claim_pkey; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_role_claim
    ADD CONSTRAINT identity_role_claim_pkey PRIMARY KEY (id);


--
-- Name: identity_role identity_role_pkey; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_role
    ADD CONSTRAINT identity_role_pkey PRIMARY KEY (id);


--
-- Name: identity_user_claim identity_user_claim_pkey; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_user_claim
    ADD CONSTRAINT identity_user_claim_pkey PRIMARY KEY (id);


--
-- Name: identity_user identity_user_pk; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_user
    ADD CONSTRAINT identity_user_pk UNIQUE (user_name);


--
-- Name: identity_user identity_user_pkey; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_user
    ADD CONSTRAINT identity_user_pkey PRIMARY KEY (id);


--
-- Name: identity_user_role identity_user_role_pkey; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_user_role
    ADD CONSTRAINT identity_user_role_pkey PRIMARY KEY (user_id);


--
-- Name: identity_user_token identity_user_token_pkey; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_user_token
    ADD CONSTRAINT identity_user_token_pkey PRIMARY KEY (user_id);


--
-- Name: worker user_pkey; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".worker
    ADD CONSTRAINT user_pkey PRIMARY KEY (id);


--
-- Name: worker user_work_id_key; Type: CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".worker
    ADD CONSTRAINT user_work_id_key UNIQUE (work_id);


--
-- Name: study_protocol_study_id_index_index; Type: INDEX; Schema: protocol; Owner: postgres
--

CREATE INDEX study_protocol_study_id_index_index ON protocol.study_protocol USING btree (study_id, index);


--
-- Name: protocol_scan_protocol_id_index_idx; Type: INDEX; Schema: scan; Owner: postgres
--

CREATE UNIQUE INDEX protocol_scan_protocol_id_index_idx ON scan.protocol_scan USING btree (protocol_id, index);


--
-- Name: analysis analysis_operator_id_fkey; Type: FK CONSTRAINT; Schema: analysis; Owner: postgres
--

ALTER TABLE ONLY analysis.analysis
    ADD CONSTRAINT analysis_operator_id_fkey FOREIGN KEY (operator_id) REFERENCES "user".doctor(id);


--
-- Name: analysis_result analysis_result_id_fkey; Type: FK CONSTRAINT; Schema: analysis; Owner: postgres
--

ALTER TABLE ONLY analysis.analysis_result
    ADD CONSTRAINT analysis_result_id_fkey FOREIGN KEY (id) REFERENCES analysis.analysis(id);


--
-- Name: analysis analysis_type_type_fk; Type: FK CONSTRAINT; Schema: analysis; Owner: postgres
--

ALTER TABLE ONLY analysis.analysis
    ADD CONSTRAINT analysis_type_type_fk FOREIGN KEY (type) REFERENCES analysis.type(type);


--
-- Name: scan_analysis scan_analysis_analysis_id_fkey; Type: FK CONSTRAINT; Schema: analysis; Owner: postgres
--

ALTER TABLE ONLY analysis.scan_analysis
    ADD CONSTRAINT scan_analysis_analysis_id_fkey FOREIGN KEY (analysis_id) REFERENCES analysis.analysis(id);


--
-- Name: scan_analysis scan_analysis_scan_id_fkey; Type: FK CONSTRAINT; Schema: analysis; Owner: postgres
--

ALTER TABLE ONLY analysis.scan_analysis
    ADD CONSTRAINT scan_analysis_scan_id_fkey FOREIGN KEY (scan_id) REFERENCES scan.scan(id);


--
-- Name: image_affine image_affine_id_fkey; Type: FK CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.image_affine
    ADD CONSTRAINT image_affine_id_fkey FOREIGN KEY (id) REFERENCES image.image(id);


--
-- Name: image image_data_type_fkey; Type: FK CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.image
    ADD CONSTRAINT image_data_type_fkey FOREIGN KEY (data_type) REFERENCES image.data_type(data_type);


--
-- Name: image image_id_fkey; Type: FK CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.image
    ADD CONSTRAINT image_id_fkey FOREIGN KEY (id) REFERENCES storage.blob(id);


--
-- Name: image_roi image_roi_id_fkey; Type: FK CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.image_roi
    ADD CONSTRAINT image_roi_id_fkey FOREIGN KEY (id) REFERENCES image.image(id);


--
-- Name: image_roi image_roi_roi_type_fkey; Type: FK CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.image_roi
    ADD CONSTRAINT image_roi_roi_type_fkey FOREIGN KEY (roi_type) REFERENCES image.roi_type(roi_type);


--
-- Name: image_shape image_shape_id_fkey; Type: FK CONSTRAINT; Schema: image; Owner: postgres
--

ALTER TABLE ONLY image.image_shape
    ADD CONSTRAINT image_shape_id_fkey FOREIGN KEY (id) REFERENCES image.image(id);


--
-- Name: patient patient_current_sex_fkey; Type: FK CONSTRAINT; Schema: patient; Owner: postgres
--

ALTER TABLE ONLY patient.patient
    ADD CONSTRAINT patient_current_sex_fkey FOREIGN KEY (current_sex) REFERENCES patient.sex(sex);


--
-- Name: patient patient_race_fkey; Type: FK CONSTRAINT; Schema: patient; Owner: postgres
--

ALTER TABLE ONLY patient.patient
    ADD CONSTRAINT patient_race_fkey FOREIGN KEY (race) REFERENCES patient.race(race);


--
-- Name: risk_factor risk_factor_patient_id_fkey; Type: FK CONSTRAINT; Schema: patient; Owner: postgres
--

ALTER TABLE ONLY patient.risk_factor
    ADD CONSTRAINT risk_factor_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES patient.patient(id);


--
-- Name: analysis_process analysis_process_analysis_id_fkey; Type: FK CONSTRAINT; Schema: process; Owner: postgres
--

ALTER TABLE ONLY process.analysis_process
    ADD CONSTRAINT analysis_process_analysis_id_fkey FOREIGN KEY (analysis_id) REFERENCES analysis.analysis(id);


--
-- Name: analysis_process analysis_process_id_fkey; Type: FK CONSTRAINT; Schema: process; Owner: postgres
--

ALTER TABLE ONLY process.analysis_process
    ADD CONSTRAINT analysis_process_id_fkey FOREIGN KEY (id) REFERENCES process.process(id);


--
-- Name: scan_process scan_process_id_fkey; Type: FK CONSTRAINT; Schema: process; Owner: postgres
--

ALTER TABLE ONLY process.scan_process
    ADD CONSTRAINT scan_process_id_fkey FOREIGN KEY (id) REFERENCES process.process(id);


--
-- Name: scan_process scan_process_scan_id_fkey; Type: FK CONSTRAINT; Schema: process; Owner: postgres
--

ALTER TABLE ONLY process.scan_process
    ADD CONSTRAINT scan_process_scan_id_fkey FOREIGN KEY (scan_id) REFERENCES scan.scan(id);


--
-- Name: study_process study_process_id_fkey; Type: FK CONSTRAINT; Schema: process; Owner: postgres
--

ALTER TABLE ONLY process.study_process
    ADD CONSTRAINT study_process_id_fkey FOREIGN KEY (id) REFERENCES process.process(id);


--
-- Name: study_process study_process_study_id_fkey; Type: FK CONSTRAINT; Schema: process; Owner: postgres
--

ALTER TABLE ONLY process.study_process
    ADD CONSTRAINT study_process_study_id_fkey FOREIGN KEY (study_id) REFERENCES study.study(id);


--
-- Name: protocol_template protocol_template_id_fkey; Type: FK CONSTRAINT; Schema: protocol; Owner: postgres
--

ALTER TABLE ONLY protocol.protocol_template
    ADD CONSTRAINT protocol_template_id_fkey FOREIGN KEY (id) REFERENCES protocol.protocol(id);


--
-- Name: study_protocol study_protocol_protocol_id_fkey; Type: FK CONSTRAINT; Schema: protocol; Owner: postgres
--

ALTER TABLE ONLY protocol.study_protocol
    ADD CONSTRAINT study_protocol_protocol_id_fkey FOREIGN KEY (protocol_id) REFERENCES protocol.protocol(id);


--
-- Name: study_protocol study_protocol_study_id_fkey; Type: FK CONSTRAINT; Schema: protocol; Owner: postgres
--

ALTER TABLE ONLY protocol.study_protocol
    ADD CONSTRAINT study_protocol_study_id_fkey FOREIGN KEY (study_id) REFERENCES study.study(id);


--
-- Name: calibration calibration_id_fkey; Type: FK CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.calibration
    ADD CONSTRAINT calibration_id_fkey FOREIGN KEY (id) REFERENCES quality_assurance.quality_assurance(id);


--
-- Name: detector_test detector_test_id_fkey; Type: FK CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.detector_test
    ADD CONSTRAINT detector_test_id_fkey FOREIGN KEY (id) REFERENCES quality_assurance.quality_assurance(id);


--
-- Name: initial_test initial_test_id_fkey; Type: FK CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.initial_test
    ADD CONSTRAINT initial_test_id_fkey FOREIGN KEY (id) REFERENCES quality_assurance.quality_assurance(id);


--
-- Name: mechanic_test mechanic_test_id_fkey; Type: FK CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.mechanic_test
    ADD CONSTRAINT mechanic_test_id_fkey FOREIGN KEY (id) REFERENCES quality_assurance.quality_assurance(id);


--
-- Name: model model_id_fkey; Type: FK CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.model
    ADD CONSTRAINT model_id_fkey FOREIGN KEY (id) REFERENCES quality_assurance.quality_assurance(id);


--
-- Name: report report_id_fkey; Type: FK CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.report
    ADD CONSTRAINT report_id_fkey FOREIGN KEY (id) REFERENCES quality_assurance.quality_assurance(id);


--
-- Name: result result_id_fkey; Type: FK CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.result
    ADD CONSTRAINT result_id_fkey FOREIGN KEY (id) REFERENCES quality_assurance.quality_assurance(id);


--
-- Name: water_model_measurement water_model_measurement_id_fkey; Type: FK CONSTRAINT; Schema: quality_assurance; Owner: postgres
--

ALTER TABLE ONLY quality_assurance.water_model_measurement
    ADD CONSTRAINT water_model_measurement_id_fkey FOREIGN KEY (id) REFERENCES quality_assurance.quality_assurance(id);


--
-- Name: protocol_scan protocol_scan_protocol_id_fkey; Type: FK CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.protocol_scan
    ADD CONSTRAINT protocol_scan_protocol_id_fkey FOREIGN KEY (protocol_id) REFERENCES protocol.protocol(id);


--
-- Name: protocol_scan protocol_scan_scan_id_fkey; Type: FK CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.protocol_scan
    ADD CONSTRAINT protocol_scan_scan_id_fkey FOREIGN KEY (scan_id) REFERENCES scan.scan(id);


--
-- Name: result_energy_image result_energy_image_high_energy_image_id_fkey; Type: FK CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.result_energy_image
    ADD CONSTRAINT result_energy_image_high_energy_image_id_fkey FOREIGN KEY (high_energy_image_id) REFERENCES image.image(id);


--
-- Name: result_energy_image result_energy_image_low_energy_image_id_fkey; Type: FK CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.result_energy_image
    ADD CONSTRAINT result_energy_image_low_energy_image_id_fkey FOREIGN KEY (low_energy_image_id) REFERENCES image.image(id);


--
-- Name: scan_result scan_result_id_fkey; Type: FK CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.scan_result
    ADD CONSTRAINT scan_result_id_fkey FOREIGN KEY (id) REFERENCES scan.scan(id);


--
-- Name: scan_result scan_result_result_energy_image_id_fkey; Type: FK CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.scan_result
    ADD CONSTRAINT scan_result_result_energy_image_id_fkey FOREIGN KEY (result_energy_image_id) REFERENCES scan.result_energy_image(id);


--
-- Name: scan_scan_mode scan_scan_mode_scan_id_fkey; Type: FK CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.scan_scan_mode
    ADD CONSTRAINT scan_scan_mode_scan_id_fkey FOREIGN KEY (scan_id) REFERENCES scan.scan(id);


--
-- Name: scan_scan_mode scan_scan_mode_scan_mode_id_fkey; Type: FK CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.scan_scan_mode
    ADD CONSTRAINT scan_scan_mode_scan_mode_id_fkey FOREIGN KEY (scan_mode_id) REFERENCES scan.scan_mode(id);


--
-- Name: scan scan_type_type_fk; Type: FK CONSTRAINT; Schema: scan; Owner: postgres
--

ALTER TABLE ONLY scan.scan
    ADD CONSTRAINT scan_type_type_fk FOREIGN KEY (scan_type) REFERENCES scan.type(type);


--
-- Name: blob blob_blob_type_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: postgres
--

ALTER TABLE ONLY storage.blob
    ADD CONSTRAINT blob_blob_type_fkey FOREIGN KEY (blob_type) REFERENCES storage.blob_type(type);


--
-- Name: study study_patient_id_fkey; Type: FK CONSTRAINT; Schema: study; Owner: postgres
--

ALTER TABLE ONLY study.study
    ADD CONSTRAINT study_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES patient.patient(id);


--
-- Name: study study_patient_sex_fkey; Type: FK CONSTRAINT; Schema: study; Owner: postgres
--

ALTER TABLE ONLY study.study
    ADD CONSTRAINT study_patient_sex_fkey FOREIGN KEY (patient_sex) REFERENCES patient.sex(sex);


--
-- Name: study study_requesting_department_id_fkey; Type: FK CONSTRAINT; Schema: study; Owner: postgres
--

ALTER TABLE ONLY study.study
    ADD CONSTRAINT study_requesting_department_id_fkey FOREIGN KEY (requesting_department_id) REFERENCES "user".department(id);


--
-- Name: study study_requesting_doctor_id_fkey; Type: FK CONSTRAINT; Schema: study; Owner: postgres
--

ALTER TABLE ONLY study.study
    ADD CONSTRAINT study_requesting_doctor_id_fkey FOREIGN KEY (requesting_doctor_id) REFERENCES "user".doctor(id);


--
-- Name: study study_risk_factor_id_fkey; Type: FK CONSTRAINT; Schema: study; Owner: postgres
--

ALTER TABLE ONLY study.study
    ADD CONSTRAINT study_risk_factor_id_fkey FOREIGN KEY (risk_factor_id) REFERENCES patient.risk_factor(id);


--
-- Name: templates templates_id_fkey; Type: FK CONSTRAINT; Schema: study; Owner: postgres
--

ALTER TABLE ONLY study.templates
    ADD CONSTRAINT templates_id_fkey FOREIGN KEY (id) REFERENCES study.study(id);


--
-- Name: analyse_result_setting analyse_result_setting_id_fkey; Type: FK CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.analyse_result_setting
    ADD CONSTRAINT analyse_result_setting_id_fkey FOREIGN KEY (id) REFERENCES system.setting(id);


--
-- Name: default_setting default_setting_id_fkey; Type: FK CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.default_setting
    ADD CONSTRAINT default_setting_id_fkey FOREIGN KEY (id) REFERENCES system.setting(id);


--
-- Name: default_setting default_setting_language_fkey; Type: FK CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.default_setting
    ADD CONSTRAINT default_setting_language_fkey FOREIGN KEY (language) REFERENCES system.available_language(language);


--
-- Name: dicom_setting dicom_setting_id_fkey; Type: FK CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.dicom_setting
    ADD CONSTRAINT dicom_setting_id_fkey FOREIGN KEY (id) REFERENCES system.setting(id);


--
-- Name: his_setting his_setting_id_fkey; Type: FK CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.his_setting
    ADD CONSTRAINT his_setting_id_fkey FOREIGN KEY (id) REFERENCES system.setting(id);


--
-- Name: report_template_setting report_template_setting_id_fkey; Type: FK CONSTRAINT; Schema: system; Owner: postgres
--

ALTER TABLE ONLY system.report_template_setting
    ADD CONSTRAINT report_template_setting_id_fkey FOREIGN KEY (id) REFERENCES system.setting(id);


--
-- Name: doctor doctor_id_fkey; Type: FK CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".doctor
    ADD CONSTRAINT doctor_id_fkey FOREIGN KEY (id) REFERENCES "user".worker(id);


--
-- Name: identity_role_claim identity_role_claim_role_id_fkey; Type: FK CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_role_claim
    ADD CONSTRAINT identity_role_claim_role_id_fkey FOREIGN KEY (role_id) REFERENCES "user".identity_role(id);


--
-- Name: identity_user_claim identity_user_claim_user_id_fkey; Type: FK CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_user_claim
    ADD CONSTRAINT identity_user_claim_user_id_fkey FOREIGN KEY (user_id) REFERENCES "user".identity_user(id);


--
-- Name: identity_user_login identity_user_login_user_id_fkey; Type: FK CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_user_login
    ADD CONSTRAINT identity_user_login_user_id_fkey FOREIGN KEY (user_id) REFERENCES "user".identity_user(id);


--
-- Name: identity_user_role identity_user_role_role_id_fkey; Type: FK CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_user_role
    ADD CONSTRAINT identity_user_role_role_id_fkey FOREIGN KEY (role_id) REFERENCES "user".identity_role(id);


--
-- Name: identity_user_role identity_user_role_user_id_fkey; Type: FK CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_user_role
    ADD CONSTRAINT identity_user_role_user_id_fkey FOREIGN KEY (user_id) REFERENCES "user".identity_user(id);


--
-- Name: identity_user_token identity_user_token_user_id_fkey; Type: FK CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".identity_user_token
    ADD CONSTRAINT identity_user_token_user_id_fkey FOREIGN KEY (user_id) REFERENCES "user".identity_user(id);


--
-- Name: operator operator_id_fkey; Type: FK CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".operator
    ADD CONSTRAINT operator_id_fkey FOREIGN KEY (operator_id) REFERENCES "user".worker(id);


--
-- Name: operator operator_user_id_fkey; Type: FK CONSTRAINT; Schema: user; Owner: postgres
--

ALTER TABLE ONLY "user".operator
    ADD CONSTRAINT operator_user_id_fkey FOREIGN KEY (user_id) REFERENCES "user".identity_user(id);


--
-- PostgreSQL database dump complete
--

