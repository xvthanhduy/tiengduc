(() => {
  "use strict";
  const AI_WORKER_URL = "https://german-schreiben-ai.xv-thanhduy.workers.dev";
  const LEVELS = ["A1","A2","B1","B2","C1"];
  const PRONOUNS = ["ich","du","er/sie/es","wir","ihr","sie/Sie"];
  const $ = id => document.getElementById(id);
  let selectedLevel = "A1";
  let selectedMode = "random";
  let activeExercise = null;
  let isGenerating = false;
  let lastRandomInfinitive = "";

  function setStatus(message,type) {
    const node = $("setupStatus");
    node.textContent = message || "";
    node.className = "status" + (type ? " " + type : "");
  }
  function setLevel(level) {
    if (!LEVELS.includes(level)) return;
    selectedLevel = level;
    document.querySelectorAll("[data-level]").forEach(button => {
      button.setAttribute("aria-pressed",String(button.dataset.level === level));
    });
  }
  function setMode(mode) {
    selectedMode = mode === "custom" ? "custom" : "random";
    document.querySelectorAll("[data-mode]").forEach(button => {
      button.setAttribute("aria-pressed",String(button.dataset.mode === selectedMode));
    });
    $("randomPanel").hidden = selectedMode !== "random";
    $("customPanel").hidden = selectedMode !== "custom";
    setStatus("");
  }
  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g,ch => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    })[ch]);
  }
  function normalizeAnswer(value) {
    return String(value == null ? "" : value).normalize("NFC").trim()
      .replace(/\s+/g," ").toLocaleLowerCase("de-DE");
  }
  function parseAIJson(reply) {
    const fence = String.fromCharCode(96).repeat(3);
    const cleaned = String(reply || "").split(fence).join("").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("AI chưa trả về dữ liệu bài tập hợp lệ. Cậu thử lại nhé.");
    try {
      return JSON.parse(cleaned.slice(start,end + 1));
    } catch (_) {
      throw new Error("Dữ liệu AI trả về chưa đúng định dạng. Cậu hãy thử tạo bài tập lại nhé.");
    }
  }
  async function requestAI(prompt,level) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(),60000);
    try {
      const response = await fetch(AI_WORKER_URL,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          action:"chat",
          level:level,
          messages:[
            {role:"system",content:"Bạn là giáo viên tiếng Đức chuyên dạy ngữ pháp cho người Việt. Hãy tạo dữ liệu chính xác tuyệt đối về chia động từ tiếng Đức ở thì Präsens. Tuân thủ JSON schema được yêu cầu. Không viết lời dẫn, không Markdown, không thêm khóa ngoài schema."},
            {role:"user",content:prompt}
          ]
        }),
        signal:controller.signal
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || data.details || "Máy chủ AI trả về lỗi (" + response.status + ").");
      let reply = data.reply || data.response || data.message || data.content || "";
      if (!reply && data.choices && data.choices[0] && data.choices[0].message) {
        reply = data.choices[0].message.content || "";
      }
      if (typeof reply !== "string" || !reply.trim()) throw new Error("AI chưa trả về bài tập. Cậu hãy thử lại nhé.");
      return parseAIJson(reply);
    } catch (error) {
      if (error && error.name === "AbortError") throw new Error("AI phản hồi quá lâu. Cậu hãy thử lại nhé.");
      if (error instanceof TypeError) throw new Error("Chưa kết nối được với máy chủ AI. Cậu kiểm tra kết nối mạng rồi thử lại nhé.");
      throw error;
    } finally {
      window.clearTimeout(timeout);
    }
  }
  function buildPrompt(mode,verb,level) {
    const levelGuidance = {
      A1:"Chọn động từ rất thông dụng trong giao tiếp cơ bản; ưu tiên quy tắc hiện tại đơn giản.",
      A2:"Chọn động từ thông dụng có thể gồm bất quy tắc hoặc tách được; mức độ nhỉnh hơn A1.",
      B1:"Chọn động từ B1, có thể là động từ phản thân, tách được hoặc đổi nguyên âm ở ngôi du/er/sie/es.",
      B2:"Chọn động từ B2 có cấu trúc hoặc biến đổi phức tạp hơn, nhưng vẫn phù hợp để luyện Präsens.",
      C1:"Chọn động từ C1, có thể mang sắc thái học thuật/chính xác, nhưng phải có cách chia Präsens chuẩn và tự nhiên."
    };
    const modeInstruction = mode === "random"
      ? "Hãy TỰ CHỌN NGẪU NHIÊN một động từ tiếng Đức phù hợp. Không mặc định chọn kommen hoặc machen; hãy thay đổi lựa chọn giữa các lần yêu cầu. Chỉ chọn một động từ thực sự tồn tại."
      : "Hãy tạo bài tập cho đúng động từ người học nhập: " + verb + ". Không đổi sang động từ khác. Nếu người dùng nhập động từ phản thân, hãy giữ đúng cấu trúc phản thân.";
    return [
      "Tạo một bài tập chia động từ tiếng Đức ở thì Präsens cho trình độ " + level + ".",
      modeInstruction,
      levelGuidance[level],
      "Bài tập có đúng sáu ngôi và đúng thứ tự: ich, du, er/sie/es, wir, ihr, sie/Sie.",
      "Trả về DUY NHẤT JSON theo schema:",
      '{"infinitive":"động từ nguyên mẫu","level":"' + level + '","tense":"Präsens","meaningVi":"nghĩa tiếng Việt ngắn gọn","verbType":"đặc điểm động từ ngắn gọn bằng tiếng Việt","hintVi":"một ghi chú ngữ pháp ngắn, chính xác bằng tiếng Việt","conjugations":[{"pronoun":"ich","prefix":"phần cố định trước ô trống","tail":"phần cố định sau ô trống, thường là hạt từ tách hoặc đại từ phản thân, có thể rỗng","answer":"dạng chia đầy đủ của động từ/cụm động từ","acceptedGaps":["phần người học phải điền"]}]}',
      "conjugations phải có đúng 6 phần tử, mỗi pronoun đúng y hệt nhãn theo thứ tự đã cho.",
      "Mỗi answer phải là dạng Präsens chuẩn đầy đủ tương ứng với đại từ, không kèm đại từ.",
      "Mỗi acceptedGaps là một mảng có ít nhất một đáp án được chấp nhận. Bắt buộc prefix + acceptedGap + tail phải tạo chính xác answer (không thêm dấu cách sai).",
      "Ví dụ kommen: ich prefix=komm, gap=e, tail rỗng, answer=komme; du prefix=komm, gap=st, answer=kommst; er/sie/es prefix=komm, gap=t, answer=kommt; wir prefix=komm, gap=en, answer=kommen; ihr prefix=komm, gap=t, answer=kommt; sie/Sie prefix=komm, gap=en, answer=kommen.",
      "Với biến đổi thân từ như fahren: du có prefix=fähr, gap=st; nhưng ich/wir có prefix=fahr. Không giữ nguyên thân từ sai.",
      "Với động từ tách được hoặc phản thân, đưa hạt từ/đại từ còn lại vào tail sau ô trống, ví dụ prefix=steh, gap=e, tail=' auf', answer='stehe auf'; hoặc prefix=freu, gap=e, tail=' mich', answer='freue mich'.",
      "Nếu không thể tách một phần điền tự nhiên (ví dụ dạng rất bất quy tắc), đặt prefix rỗng và tail rỗng, acceptedGaps=[answer] để người học nhập toàn bộ dạng chia. Không tạo khoảng trống vô lý.",
      "Không dùng dấu chấm lửng trong prefix, tail, answer hoặc acceptedGaps. Không đưa đại từ vào answer. Không cho câu trả lời ở trường hintVi.",
      "Trả đúng trình độ được yêu cầu. Không tự ý đổi thì; chỉ dùng Präsens."
    ].join("\n");
  }
  function validateExercise(raw,level,sourceMode) {
    if (!raw || typeof raw !== "object") throw new Error("Bài tập AI trả về không hợp lệ.");
    const infinitive = String(raw.infinitive || "").trim();
    const meaningVi = String(raw.meaningVi || "").trim();
    if (!infinitive || !meaningVi) throw new Error("Bài tập còn thiếu động từ hoặc nghĩa tiếng Việt.");
    if (raw.tense && !/präsens/i.test(String(raw.tense))) {
      throw new Error("AI trả về sai thì. Phiên bản này chỉ nhận bài tập Präsens.");
    }
    if (!Array.isArray(raw.conjugations) || raw.conjugations.length !== 6) {
      throw new Error("Bài tập chưa có đủ sáu ngôi. Cậu hãy tạo lại nhé.");
    }
    const conjugations = raw.conjugations.map((row,index) => {
      const expectedPronoun = PRONOUNS[index];
      if (!row || String(row.pronoun || "").trim() !== expectedPronoun) {
        throw new Error("Thứ tự sáu ngôi chưa chính xác. Cậu hãy tạo lại nhé.");
      }
      const answer = String(row.answer || "").trim();
      const prefix = String(row.prefix || "");
      const tail = String(row.tail || "");
      if (!answer) throw new Error("Thiếu đáp án cho ngôi " + expectedPronoun + ".");
      let acceptedGaps = Array.isArray(row.acceptedGaps)
        ? row.acceptedGaps.map(value => String(value || "")).filter(value => value.length > 0)
        : [];
      if (!acceptedGaps.length) {
        if (answer.startsWith(prefix) && answer.endsWith(tail) && answer.length >= prefix.length + tail.length) {
          acceptedGaps = [answer.slice(prefix.length,answer.length - tail.length)];
        } else {
          acceptedGaps = [answer];
        }
      }
      const splitIsValid = acceptedGaps.every(gap => normalizeAnswer(prefix + gap + tail) === normalizeAnswer(answer));
      if (!splitIsValid) return {pronoun:expectedPronoun,prefix:"",tail:"",answer:answer,acceptedGaps:[answer]};
      return {pronoun:expectedPronoun,prefix:prefix,tail:tail,answer:answer,acceptedGaps:acceptedGaps};
    });
    return {
      infinitive:infinitive,level:level,tense:"Präsens",
      meaningVi:meaningVi,
      verbType:String(raw.verbType || "Chia động từ hiện tại"),
      hintVi:String(raw.hintVi || "Hãy chú ý sự khác biệt giữa các ngôi."),
      sourceMode:sourceMode,conjugations:conjugations
    };
  }
  function setGenerating(isBusy) {
    isGenerating = isBusy;
    $("randomButton").disabled = isBusy;
    $("customButton").disabled = isBusy;
    $("customVerbInput").disabled = isBusy;
    document.querySelectorAll("[data-level],[data-mode]").forEach(button => {
      button.disabled = isBusy;
    });
  }
  async function generateExercise(mode) {
    if (isGenerating) return;
    const levelForRequest = selectedLevel;
    const customVerb = $("customVerbInput").value.trim();
    if (mode === "custom" && !customVerb) {
      setStatus("Cậu nhập một động từ tiếng Đức trước nhé.","error");
      $("customVerbInput").focus();
      return;
    }
    if (mode === "custom" && !/^[A-Za-zÄÖÜäöüßẞ\s'-]{2,60}$/i.test(customVerb)) {
      setStatus("Hãy nhập động từ bằng chữ cái tiếng Đức, ví dụ: kommen hoặc sich freuen.","error");
      $("customVerbInput").focus();
      return;
    }
    setGenerating(true);
    const button = mode === "random" ? $("randomButton") : $("customButton");
    button.textContent = "Đang tạo bài…";
    setStatus("SIERRA đang chuẩn bị sáu dạng chia ở thì Präsens…");
    try {
      let raw = await requestAI(buildPrompt(mode,customVerb,levelForRequest),levelForRequest);
      let exercise = validateExercise(raw,levelForRequest,mode);
      if (mode === "custom" && normalizeAnswer(exercise.infinitive) !== normalizeAnswer(customVerb)) {
        throw new Error("AI đã đổi động từ cậu nhập. Tớ chưa hiển thị bài tập sai từ; cậu hãy thử tạo lại nhé.");
      }
      if (mode === "random") {
        if (normalizeAnswer(exercise.infinitive) === normalizeAnswer(lastRandomInfinitive)) {
          setStatus("AI vừa chọn lại động từ trước đó. Tớ đang thử chọn một động từ khác…");
          raw = await requestAI(
            buildPrompt(mode,customVerb,levelForRequest) + "\nKhông được chọn lại động từ " + lastRandomInfinitive + ".",
            levelForRequest
          );
          exercise = validateExercise(raw,levelForRequest,mode);
        }
        lastRandomInfinitive = exercise.infinitive;
      }
      activeExercise = exercise;
      renderExercise(activeExercise);
      $("exercisePanel").hidden = false;
      $("exercisePanel").scrollIntoView({behavior:"smooth",block:"start"});
      setStatus("Đã tạo bài tập. Cậu hãy điền đủ sáu ngôi nhé.","success");
    } catch (error) {
      setStatus(error.message || "Chưa tạo được bài tập. Cậu thử lại nhé.","error");
    } finally {
      setGenerating(false);
      button.textContent = mode === "random" ? "✦ Chọn động từ ngẫu nhiên" : "Tạo bài tập →";
    }
  }
  function renderExercise(exercise) {
    $("exerciseLevel").textContent = exercise.level;
    $("exerciseType").textContent = exercise.sourceMode === "random" ? "AI · RANDOM" : "ĐỘNG TỪ CỦA TÔI";
    $("verbTitle").textContent = exercise.infinitive;
    $("verbMeaning").textContent = exercise.meaningVi + " · " + exercise.verbType;
    $("conjugationRows").innerHTML = exercise.conjugations.map((row,index) => {
      return '<tr data-row-index="' + index + '">' +
        '<td>' + escapeHTML(row.pronoun) + '</td>' +
        '<td><div class="answer-line">' +
          (row.prefix ? '<span class="answer-prefix">' + escapeHTML(row.prefix) + '</span>' : '') +
          '<input class="answer-input" type="text" inputmode="text" autocomplete="off" autocapitalize="none" spellcheck="false" data-answer-index="' + index + '" aria-label="Phần còn thiếu cho ' + escapeHTML(row.pronoun) + '" placeholder="…" />' +
          (row.tail ? '<span class="answer-tail">' + escapeHTML(row.tail) + '</span>' : '') +
        '</div><span class="row-result" data-result-index="' + index + '" aria-live="polite"></span></td>' +
      '</tr>';
    }).join("");
    $("scorePanel").hidden = true;
    $("grammarTip").hidden = true;
    $("checkButton").disabled = false;
    $("conjugationRows").querySelectorAll("input").forEach(input => {
      input.addEventListener("keydown",event => {
        if (event.key === "Enter") {
          const allInputs = Array.from($("conjugationRows").querySelectorAll("input"));
          const next = allInputs[allInputs.indexOf(input) + 1];
          if (next) next.focus();
          else $("checkButton").focus();
        }
      });
    });
    const firstInput = $("conjugationRows").querySelector("input");
    if (firstInput) firstInput.focus({preventScroll:true});
  }
  function checkAnswers() {
    if (!activeExercise) return;
    let correctCount = 0;
    activeExercise.conjugations.forEach((row,index) => {
      const input = document.querySelector('[data-answer-index="' + index + '"]');
      const result = document.querySelector('[data-result-index="' + index + '"]');
      const provided = input ? input.value : "";
      const isCorrect = row.acceptedGaps.some(gap => normalizeAnswer(gap) === normalizeAnswer(provided));
      if (isCorrect) correctCount += 1;
      if (input) {
        input.disabled = true;
        input.classList.toggle("correct",isCorrect);
        input.classList.toggle("incorrect",!isCorrect);
      }
      if (result) {
        result.className = "row-result " + (isCorrect ? "correct" : "incorrect");
        result.textContent = isCorrect ? "✓ Chính xác" : "Đáp án: " + row.answer;
      }
    });
    const total = activeExercise.conjugations.length;
    $("scoreNumber").textContent = correctCount + "/" + total;
    $("scoreTitle").textContent = correctCount === total
      ? "Ausgezeichnet! Hoàn hảo!"
      : correctCount >= 4 ? "Sehr gut! Làm tốt lắm!" : "Cùng luyện thêm nhé!";
    $("scoreDescription").textContent = "Cậu hoàn thành " + correctCount + " trên " + total + " dạng chia.";
    $("scorePanel").hidden = false;
    $("grammarTip").textContent = "Ghi nhớ: " + activeExercise.hintVi;
    $("grammarTip").hidden = false;
    $("checkButton").disabled = true;
  }
  function retryExercise() {
    if (!activeExercise) return;
    renderExercise(activeExercise);
    const firstInput = $("conjugationRows").querySelector("input");
    if (firstInput) firstInput.focus({preventScroll:true});
  }
  function resetToSetup() {
    $("exercisePanel").hidden = true;
    $("setupPanel").scrollIntoView({behavior:"smooth",block:"start"});
    setStatus("Cậu có thể đổi cấp độ hoặc chọn một động từ khác.");
  }

  document.querySelectorAll("[data-level]").forEach(button => {
    button.addEventListener("click",() => setLevel(button.dataset.level));
  });
  document.querySelectorAll("[data-mode]").forEach(button => {
    button.addEventListener("click",() => setMode(button.dataset.mode));
  });
  $("randomButton").addEventListener("click",() => generateExercise("random"));
  $("customButton").addEventListener("click",() => generateExercise("custom"));
  $("customVerbInput").addEventListener("keydown",event => {
    if (event.key === "Enter") generateExercise("custom");
  });
  $("checkButton").addEventListener("click",checkAnswers);
  $("retryButton").addEventListener("click",retryExercise);
  $("nextButton").addEventListener("click",() => generateExercise(activeExercise ? activeExercise.sourceMode : selectedMode));
  $("backButton").addEventListener("click",resetToSetup);
  setMode("random");
})();