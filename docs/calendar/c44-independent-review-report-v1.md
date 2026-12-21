# SIERRA Calendar
# C44 — Independent Review Report

**Review subject:** C39 Revision 3 — Gate A Forward SQL Design Preparation  
**Review type:** Independent Documentation & Security Design Review  
**Review result:** **FAIL**  
**Date:** 21 December 2026

---

## 1. Executive Summary

C39 Revision 3 đã cải thiện đáng kể so với Revision 2, đặc biệt ở các nội dung inventory, privilege analysis, migration preconditions và recovery documentation.

Tuy nhiên, tài liệu vẫn còn ba vấn đề HIGH ảnh hưởng trực tiếp đến tính đầy đủ của security boundary và khả năng kiểm soát migration.

**Final verdict: FAIL — C39 Revision 3 is not accepted for migration drafting.**

| Severity | Findings |
|---|---:|
| BLOCKER | 0 |
| HIGH | 3 |
| MEDIUM | 2 |
| LOW | 1 |
| **Total** | **6** |

Không có cơ sở để chuyển sang migration drafting hoặc Development database access.

## 2. HIGH Findings

### C44-H-01 — Incomplete Indirect SECURITY DEFINER Trigger Reachability

**Severity:** HIGH  
**Status:** OPEN

**Affected section:** C39 §5.4 — N-01

**Problem**

C39 Revision 3 có mở rộng phạm vi inventory sang:

- Triggers trên các bảng khác.
- Event triggers.
- Scheduled jobs.
- Các function có `SECURITY DEFINER`.
- Các function có cấu hình `session_replication_role`.

Tuy nhiên, quy tắc phân loại hiện tại vẫn có một lỗ hổng:

Một function không được API role cấp quyền `EXECUTE` trực tiếp có thể bị phân loại là nằm ngoài API boundary.

Điều này chưa đủ an toàn.

PostgreSQL không yêu cầu invoking role phải có quyền `EXECUTE` trực tiếp trên trigger function khi trigger được kích hoạt thông qua thao tác DML trên bảng.

Do đó, API role có quyền DML trên một bảng khác vẫn có thể gián tiếp kích hoạt SECURITY DEFINER trigger function.

**Required remediation**

Phải bổ sung phân tích:

1. Trigger attachment trên từng bảng.
2. DML privileges của các API roles trên bảng kích hoạt trigger.
3. Trigger-to-function mapping.
4. Function owner và SECURITY DEFINER status.
5. Nested function call paths.
6. Khả năng tiếp cận các protected operations.
7. Event trigger và scheduled execution paths khi có liên quan.

Không được loại một function khỏi API security boundary chỉ vì thiếu quyền EXECUTE trực tiếp.

### C44-H-02 — PC-17 and PC-18 Missing from Operational Preconditions

**Severity:** HIGH  
**Status:** OPEN

**Affected sections:** C39 §7.1 và §8.1

**Problem**

C39 Revision 3 đã định nghĩa PC-17 và PC-18 trong §8.1.

Tuy nhiên, tại §7.1 step 5, trình tự thực thi precondition vẫn chỉ yêu cầu:

`PC-01 through PC-16`

Điều này tạo ra sự không nhất quán giữa:

- Precondition definitions.
- Actual migration execution sequence.
- Evidence requirements.

Một precondition được định nghĩa nhưng không được đưa vào trình tự kiểm tra thực tế có thể bị bỏ qua.

**Required remediation**

Cập nhật trình tự §7.1 để bao gồm PC-01 đến PC-18.

Làm rõ:

- Thời điểm tính PC-17 và PC-18.
- Evidence bắt buộc.
- Điều kiện PASS/FAIL.
- Cách xử lý khi inventory không đầy đủ.
- Việc tái kiểm tra trước migration application.
- Quan hệ với M0-draft và M0-final.

Không được cho phép tiến hành migration drafting hoặc application nếu PC-17/PC-18 chưa được đánh giá thành công.

### C44-H-03 — Incomplete Integrity Digest Coverage

**Severity:** HIGH  
**Status:** OPEN

**Affected section:** C39 §8.1 — PC-17 / PC-18

**Problem**

Digest specifications hiện tại chưa ràng buộc đầy đủ security boundary.

**PC-17 hiện tại**

Digest tập trung vào:

- Owner.
- `proconfig`.
- `proacl`.
- `md5(prosrc)`.

Nhưng chưa bao phủ đầy đủ các yếu tố có thể làm thay đổi effective execution boundary:

- Effective EXECUTE privileges.
- Role membership.
- INHERIT behavior.
- SET ROLE paths.
- Parameter ACL.
- PostgREST exposure.
- Indirect trigger reachability.

**PC-18 hiện tại**

Digest có effective table privilege matrix và `pg_default_acl`, nhưng chưa mô tả đầy đủ việc ràng buộc membership graph và SET-only membership paths.

Điều này có nghĩa là effective privilege boundary có thể thay đổi trong khi các trường đang được hash vẫn không thay đổi.

**Required remediation**

Mở rộng PC-17 để bao gồm toàn bộ function execution boundary và indirect invocation relationships.

Mở rộng PC-18 để bao gồm:

- Effective table privileges.
- Column-level privileges.
- TRIGGER, TRUNCATE và REFERENCES.
- Table ownership.
- Role attributes.
- Membership graph.
- INHERIT, SET và ADMIN options.
- SET ROLE-only paths.
- Default privileges.
- Relevant schema privileges.
- Khả năng tạo hoặc thay đổi trigger.

Đồng thời phải xác định canonical serialization, ordering, encoding, NULL representation và hash algorithm.

Nếu không thể chứng minh inventory đầy đủ, precondition phải tiếp tục BLOCKED.

## 3. MEDIUM Findings

### C44-M-01 — E-17 Trigger Attachment Mapping

**Severity:** MEDIUM  
**Status:** OPEN

E-17 cần mô tả rõ hơn mối quan hệ giữa:

- Trigger.
- Triggered table.
- Trigger function.
- Function owner.
- Invoking roles.
- Indirect execution path.

Chỉ liệt kê function và ACL là chưa đủ để chứng minh khả năng tiếp cận thực tế.

### C44-M-02 — TQ-01 Restore Behavior Evidence

**Severity:** MEDIUM  
**Status:** OPEN

Các giả định liên quan đến trigger behavior khi restore vẫn cần project-specific evidence.

Tài liệu PostgreSQL hoặc Supabase tổng quát không tự động chứng minh hành vi của Development project cụ thể.

TQ-01 phải tiếp tục OPEN cho đến khi có bằng chứng phù hợp.

## 4. LOW Finding

### C44-L-01 — pg_dump Post-data Description

**Severity:** LOW  
**Status:** OPEN

**Affected section:** C39 §5.6

Mô tả về full schema-and-data `pg_dump` đang khái quát quá rộng rằng post-data tạo ra indexes, constraints và triggers.

Cần phân biệt:

- Table-level constraints, chẳng hạn CHECK và NOT NULL.
- Các object được phục hồi trong post-data phase, chẳng hạn indexes và triggers.

Điều chỉnh câu chữ để tránh khẳng định sai về thứ tự và phạm vi phục hồi.

## 5. Positive Observations

C39 Revision 3 có những cải thiện đáng ghi nhận:

- N-03 được cải thiện.
- N-05 đến N-11 có tiến triển về documentation.
- Migration preconditions được mô tả rõ hơn.
- Recovery và migration history được mở rộng.
- E-17/E-18 đã có cấu trúc inventory cụ thể hơn.
- Các giới hạn về privileged execution boundary đã được đề cập.

Tuy nhiên, việc cải thiện documentation không đồng nghĩa với việc đã có runtime evidence.

Không được chuyển trạng thái các finding thành CLOSED chỉ dựa trên nội dung tự đánh giá của tác giả.

## 6. Governance Status

Tại thời điểm C44, trạng thái được giữ nguyên:

| Item | Status |
|---|---|
| Gate A | NOT PASSED |
| Gate B | NOT PASSED |
| D03 | OPEN |
| D-C41-01 | OPEN |
| D-C41-02 | OPEN |
| D-C43-01 | OPEN |
| CA-01 | OPEN |
| Cloud Adapter | BLOCKED |
| Migration drafting | NOT AUTHORIZED |
| Development DB access | NOT AUTHORIZED |

Không có Founder decision mới được đưa ra trong quá trình C44.

Đặc biệt, C44 không phê duyệt việc thu hồi TRIGGER, TRUNCATE hoặc REFERENCES privileges từ `service_role`.

## 7. Evidence and Review Limitations

C44 là independent documentation and design review.

C44 không thực hiện:

- SQL execution.
- Supabase database inspection.
- Schema modification.
- ACL modification.
- Trigger or function modification.
- Runtime integration testing.
- Cloud Adapter implementation.
- Production access.

Do đó, C44 không chứng minh trạng thái thực tế của database.

Các nội dung phụ thuộc vào live Development inventory và runtime evidence vẫn phải được xác minh riêng theo quy trình được Founder cho phép.

## 8. Required Next Action

Không tiến hành migration drafting.

Thực hiện C45 — C39 Revision 4 Documentation Remediation, tập trung vào:

1. C44-H-01: Indirect SECURITY DEFINER Trigger Reachability.
2. C44-H-02: PC-17/PC-18 Operational Preconditions.
3. C44-H-03: Integrity Digest Completeness.
4. C44-M-01: E-17 Trigger Mapping.
5. C44-M-02: TQ-01 Project-specific Evidence.
6. C44-L-01: pg_dump Post-data Wording.

Sau khi hoàn tất, chuyển tài liệu sang C46 Independent Review.

---

**Final Decision: FAIL**

**C39 Revision 3 is not accepted for migration drafting.**

**Next review:** C46 — Independent Review of C39 Revision 4.

**Governance principle:** Documentation remediation does not constitute Founder approval, Gate A approval, database authorization or implementation authorization.
