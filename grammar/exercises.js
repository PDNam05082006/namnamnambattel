// The first twelve topics keep their original first set and progress IDs.
const extraTopics = [
  { sets: [
    {"example":"The soup is hot.","audio":"My cousins are twins.","gap":"I [am] hungry. (be)","error":"The keys is here.|The keys are here.","rewrite":"The shops are closed. → Đặt câu hỏi có hoặc không|Are the shops closed?"},
    {"example":"Our seats are near the stage.","audio":"It is midnight.","gap":"Your coat [is] wet.","error":"I are ready.|I am ready.","rewrite":"Sam is awake. → Đặt câu hỏi có hoặc không|Is Sam awake?"},
    {"example":"You are my best friend.","audio":"We are in London.","gap":"These shoes [are] new.","error":"My parents am doctors.|My parents are doctors.","rewrite":"They are musicians. → Đặt câu hỏi có hoặc không|Are they musicians?"}
  ] },
  { sets: [
    {"example":"My cat loves fish.","audio":"We often visit grandma.","gap":"Ben [fixes] bikes. (fix)","error":"Tom wash cars.|Tom washes cars.","rewrite":"Lan sings well. → Đặt câu hỏi với Do hoặc Does|Does Lan sing well?"},
    {"example":"She cooks every evening.","audio":"They enjoy hiking.","gap":"My aunt [teaches] art. (teach)","error":"He carry boxes.|He carries boxes.","rewrite":"They work here. → Đặt câu hỏi với Do hoặc Does|Do they work here?"},
    {"example":"The bus leaves at noon.","audio":"Dad grows tomatoes.","gap":"We [study] French. (study)","error":"Does she likes tea?|Does she like tea?","rewrite":"He reads comics. → Đặt câu hỏi với Do hoặc Does|Does he read comics?"}
  ] },
  { sets: [
    {"example":"My dog is sleeping.","audio":"I am packing my bag.","gap":"They [are running] now. (run)","error":"She are dancing.|She is dancing.","rewrite":"They are playing. → Chuyển sang phủ định, không viết tắt|They are not playing."},
    {"example":"She is washing her hair.","audio":"We are cooking rice.","gap":"He [is writing] now. (write)","error":"We are swim.|We are swimming.","rewrite":"Tim is sleeping. → Chuyển sang phủ định, không viết tắt|Tim is not sleeping."},
    {"example":"The kids are building a robot.","audio":"It is raining outside.","gap":"I [am studying] now. (study)","error":"I is driving.|I am driving.","rewrite":"We are leaving. → Chuyển sang phủ định, không viết tắt|We are not leaving."}
  ] },
  { sets: [
    {"example":"I need a uniform.","audio":"She found an egg.","gap":"He has [a] bike. (a/an)","error":"We saw a eagle.|We saw an eagle.","rewrite":"She has one idea. → Thay one bằng mạo từ|She has an idea."},
    {"example":"He is an engineer.","audio":"I saw a unicorn.","gap":"It is [an] honest mistake. (a/an)","error":"This is an useful tool.|This is a useful tool.","rewrite":"I found one coin. → Thay one bằng mạo từ|I found a coin."},
    {"example":"She brought a camera.","audio":"We booked a hotel.","gap":"I saw [an] owl. (a/an)","error":"He ate a apple.|He ate an apple.","rewrite":"He wants one orange. → Thay one bằng mạo từ|He wants an orange."}
  ] },
  { sets: [
    {"example":"We met last summer.","audio":"I took a taxi.","gap":"I [ate] early yesterday. (eat)","error":"Did you saw him?|Did you see him?","rewrite":"They won. → Đặt câu hỏi với Did|Did they win?"},
    {"example":"She wrote a letter.","audio":"Tom broke his glasses.","gap":"He [paid] yesterday. (pay)","error":"She buyed milk yesterday.|She bought milk yesterday.","rewrite":"He left early. → Đặt câu hỏi với Did|Did he leave early?"},
    {"example":"He slept until noon.","audio":"We found a wallet.","gap":"We [came] home yesterday. (come)","error":"They goed fishing yesterday.|They went fishing yesterday.","rewrite":"You slept well. → Đặt câu hỏi với Did|Did you sleep well?"}
  ] },
  { sets: [
    {"example":"Gold is heavier than silver.","audio":"The lake is deeper than the pond.","gap":"This route is [shorter] than ours. (short)","error":"This box is more lighter than that one.|This box is lighter than that one.","rewrite":"Kim is older than Jo. → Đảo hai đối tượng, dùng tính từ trái nghĩa|Jo is younger than Kim."},
    {"example":"A plane is faster than a car.","audio":"The blue dress is cheaper.","gap":"Art is [more interesting] than math. (interesting)","error":"He is more taller than me.|He is taller than me.","rewrite":"A is cheaper than B. → Đảo hai đối tượng, dùng tính từ trái nghĩa|B is more expensive than A."},
    {"example":"Her coat is warmer than mine.","audio":"My garden is smaller.","gap":"This bed is [softer] than mine. (soft)","error":"My bag is heavyer than his.|My bag is heavier than his.","rewrite":"Max is slower than Ray. → Đảo hai đối tượng, dùng tính từ trái nghĩa|Ray is faster than Max."}
  ] },
  { sets: [
    {"example":"The party starts at seven.","audio":"We travel in August.","gap":"Meet me [at] midnight. (at/on/in)","error":"She arrived in Friday.|She arrived on Friday.","rewrite":"We eat at midday. → Dùng noon|We eat at noon."},
    {"example":"I work on Sundays.","audio":"It snowed in January.","gap":"He retired [in] 2019. (at/on/in)","error":"I wake up on six.|I wake up at six.","rewrite":"I start at noon. → Dùng twelve|I start at twelve."},
    {"example":"School starts in September.","audio":"He swims on Tuesdays.","gap":"She left [on] Monday morning. (at/on/in)","error":"It happened at May.|It happened in May.","rewrite":"The film ends at midnight. → Dùng twelve at night|The film ends at twelve at night."}
  ] },
  { sets: [
    {"example":"I have visited Paris twice.","audio":"She has already left.","gap":"He [has known] me for years. (know)","error":"She has ate lunch.|She has eaten lunch.","rewrite":"We last met in April. → Dùng hiện tại hoàn thành phủ định với since|We have not met since April."},
    {"example":"They have finished dinner.","audio":"We have never tried skiing.","gap":"I have lived here [since] 2015. (for/since)","error":"I have took the test.|I have taken the test.","rewrite":"She last called in June. → Dùng hiện tại hoàn thành phủ định với since|She has not called since June."},
    {"example":"He has lost his passport.","audio":"You have changed a lot.","gap":"We have waited [for] hours. (for/since)","error":"They has just arrived.|They have just arrived.","rewrite":"He last wrote in March. → Dùng hiện tại hoàn thành phủ định với since|He has not written since March."}
  ] },
  { sets: [
    {"example":"English is spoken here.","audio":"The cake was baked yesterday.","gap":"The car was [stolen] last night. (steal)","error":"The bag was find here.|The bag was found here.","rewrite":"Ben wrote the letter. → Đổi sang bị động, giữ tác nhân|The letter was written by Ben."},
    {"example":"The rooms are cleaned daily.","audio":"My phone was repaired.","gap":"These hats are [made] here. (make)","error":"The apples was washed.|The apples were washed.","rewrite":"Sue feeds the cats. → Đổi sang bị động, giữ tác nhân|The cats are fed by Sue."},
    {"example":"The road was closed yesterday.","audio":"The seats are reserved.","gap":"The door was [shut] at noon. (shut)","error":"The song was sing twice.|The song was sung twice.","rewrite":"Tom fixed the lock. → Đổi sang bị động, giữ tác nhân|The lock was fixed by Tom."}
  ] },
  { sets: [
    {"example":"I will call if I can.","audio":"If you hurry, you will catch the bus.","gap":"If it [snows], we will ski. (snow)","error":"If she will win, we will cheer.|If she wins, we will cheer.","rewrite":"Hurry and you will arrive on time. → Dùng If you và will|If you hurry, you will arrive on time."},
    {"example":"If I see Jo, I will wave.","audio":"We will swim if it is warm.","gap":"If he [agrees], I will go. (agree)","error":"If it will rain, we will cancel.|If it rains, we will cancel.","rewrite":"Ask and you will learn. → Dùng If you và will|If you ask, you will learn."},
    {"example":"You will improve if you practice.","audio":"If I finish early, I will cook.","gap":"If he [is] late, I will wait. (be)","error":"If he will ask, I will answer.|If he asks, I will answer.","rewrite":"Try again and you will succeed. → Dùng If you và will|If you try again, you will succeed."}
  ] },
  { sets: [
    {"example":"I would have gone if you had called.","audio":"If we had hurried, we would have won.","gap":"If he [had studied], he would have passed. (study)","error":"If we had run, we would have catch it.|If we had run, we would have caught it.","rewrite":"I lost because I hesitated. → Dùng If và điều kiện loại ba, phủ định cả hai mệnh đề|If I had not hesitated, I would not have lost."},
    {"example":"If she had listened, she would have understood.","audio":"I would have paid if I had known.","gap":"If I had seen it, I [would have stopped]. (would/stop)","error":"If she had called, I would of answered.|If she had called, I would have answered.","rewrite":"We failed because we rushed. → Dùng If và điều kiện loại ba, phủ định cả hai mệnh đề|If we had not rushed, we would not have failed."},
    {"example":"They would have stayed if we had invited them.","audio":"If you had asked, I would have explained.","gap":"If we [had taken] a taxi, we would have arrived earlier. (take)","error":"If I had knew, I would have refused.|If I had known, I would have refused.","rewrite":"He fell because he slipped. → Dùng If và điều kiện loại ba, phủ định cả hai mệnh đề|If he had not slipped, he would not have fallen."}
  ] },
  { sets: [
    {"example":"Never have we seen such beauty.","audio":"Never has he worked harder.","gap":"Never [have] they felt so free. (have/has)","error":"Never she has complained.|Never has she complained.","rewrite":"I have never seen snow. → Bắt đầu bằng Never|Never have I seen snow."},
    {"example":"Never has she looked happier.","audio":"Never have I been so tired.","gap":"Never [has] it seemed so clear. (have/has)","error":"Never we have met before.|Never have we met before.","rewrite":"He has never flown alone. → Bắt đầu bằng Never|Never has he flown alone."},
    {"example":"Never have they lost at home.","audio":"Never has it rained so much.","gap":"Never [have] I waited so long. (have/has)","error":"Never he has lied to me.|Never has he lied to me.","rewrite":"They have never visited Japan. → Bắt đầu bằng Never|Never have they visited Japan."}
  ] },
  {"level":"A1","title":"There is và there are","formula":"There is + số ít · There are + số nhiều","rule":"Dùng để nói có gì ở một nơi. Chọn is hoặc are theo danh từ theo sau.", sets: [
    {"example":"There is a mouse outside.","audio":"There are two exits.","gap":"There [is] a park nearby.","error":"There is three desks.|There are three desks.","rewrite":"There is a pool. → Đặt câu hỏi có hoặc không|Is there a pool?"},
    {"example":"There are flowers everywhere.","audio":"There is a train at noon.","gap":"There [are] five chairs.","error":"There are a queue.|There is a queue.","rewrite":"There are stairs. → Đặt câu hỏi có hoặc không|Are there stairs?"},
    {"example":"There is milk in the fridge.","audio":"There are birds on the roof.","gap":"There [is] some tea left.","error":"There are a hole here.|There is a hole here.","rewrite":"There is a lift. → Đặt câu hỏi có hoặc không|Is there a lift?"},
    {"example":"There are no tickets left.","audio":"There is a bridge ahead.","gap":"There [are] two doors.","error":"There is many trees.|There are many trees.","rewrite":"There are lockers. → Đặt câu hỏi có hoặc không|Are there lockers?"}
  ] },
  {"level":"A1","title":"Tính từ sở hữu","formula":"my, your, his, her, its, our, their + danh từ","rule":"Chọn tính từ theo người sở hữu. Phân biệt its chỉ sở hữu và it’s viết tắt của it is.", sets: [
    {"example":"My shoes are blue.","audio":"His bicycle is new.","gap":"I lost [my] pen. (I)","error":"We like we school.|We like our school.","rewrite":"This is Tom's hat. → Thay chủ sở hữu bằng tính từ sở hữu|This is his hat."},
    {"example":"Their garden is lovely.","audio":"Her sister lives abroad.","gap":"He washed [his] hands. (he)","error":"She forgot she ticket.|She forgot her ticket.","rewrite":"That is Mia's scarf. → Thay chủ sở hữu bằng tính từ sở hữu|That is her scarf."},
    {"example":"Our house has a balcony.","audio":"Your phone is ringing.","gap":"They sold [their] house. (they)","error":"I love me dog.|I love my dog.","rewrite":"These are the boys' books. → Thay chủ sở hữu bằng tính từ sở hữu|These are their books."},
    {"example":"The dog wagged its tail.","audio":"My friends are here.","gap":"We love [our] city. (we)","error":"He packed him lunch.|He packed his lunch.","rewrite":"This is the cat's bowl. → Thay chủ sở hữu bằng tính từ sở hữu|This is its bowl."}
  ] },
  {"level":"A1","title":"Can và khả năng","formula":"can + động từ nguyên mẫu","rule":"Sau can không dùng to hay thêm s. Đặt can trước chủ ngữ để hỏi về khả năng.", sets: [
    {"example":"My sister can skate.","audio":"I can play chess.","gap":"He can [run] fast. (run)","error":"She can sings well.|She can sing well.","rewrite":"You can swim. → Đặt câu hỏi với Can|Can you swim?"},
    {"example":"She can speak Korean.","audio":"They can ride horses.","gap":"We can [help] today. (help)","error":"I can to cook.|I can cook.","rewrite":"Ben can drive. → Đặt câu hỏi với Can|Can Ben drive?"},
    {"example":"We can see the mountains.","audio":"He can fix computers.","gap":"She can [read] music. (read)","error":"They can to dance.|They can dance.","rewrite":"She can dive. → Đặt câu hỏi với Can|Can she dive?"},
    {"example":"The baby can crawl.","audio":"My uncle can paint.","gap":"They can [come] tomorrow. (come)","error":"He can plays tennis.|He can play tennis.","rewrite":"They can ski. → Đặt câu hỏi với Can|Can they ski?"}
  ] },
  {"level":"A1","title":"Đại từ tân ngữ","formula":"me, you, him, her, it, us, them","rule":"Dùng dạng tân ngữ sau động từ hoặc giới từ. Thay đúng người hoặc vật đã được nhắc tới.", sets: [
    {"example":"She knows him well.","audio":"They invited us.","gap":"Please call [me]. (I)","error":"We saw they.|We saw them.","rewrite":"I met Anna. → Thay tân ngữ bằng đại từ|I met her."},
    {"example":"I will tell them.","audio":"He waited for her.","gap":"Come with [us]. (we)","error":"This is for he.|This is for him.","rewrite":"She likes the song. → Thay tân ngữ bằng đại từ|She likes it."},
    {"example":"He gave me flowers.","audio":"I remember you.","gap":"We miss [them]. (they)","error":"I thanked she.|I thanked her.","rewrite":"We visited our friends. → Thay tân ngữ bằng đại từ|We visited them."},
    {"example":"Please show it to me.","audio":"She listened to him.","gap":"I trust [her]. (she)","error":"They helped we.|They helped us.","rewrite":"I called Jack. → Thay tân ngữ bằng đại từ|I called him."}
  ] },
  {"level":"A2","title":"Quá khứ tiếp diễn","formula":"was / were + V-ing","rule":"Diễn tả việc đang xảy ra tại một thời điểm trong quá khứ. Dùng were với you, we, they.", sets: [
    {"example":"I was reading at midnight.","audio":"They were singing together.","gap":"We [were eating] at six. (eat)","error":"They was laughing.|They were laughing.","rewrite":"He was cooking. → Đặt câu hỏi có hoặc không|Was he cooking?"},
    {"example":"She was walking home.","audio":"We were waiting outside.","gap":"He [was driving] at noon. (drive)","error":"I was sleep.|I was sleeping.","rewrite":"They were swimming. → Đặt câu hỏi có hoặc không|Were they swimming?"},
    {"example":"The phone was ringing.","audio":"It was getting dark.","gap":"I [was working] at eight. (work)","error":"She were listening.|She was listening.","rewrite":"You were studying. → Đặt câu hỏi có hoặc không|Were you studying?"},
    {"example":"He was playing football.","audio":"The children were shouting.","gap":"You [were talking] then. (talk)","error":"We were dance.|We were dancing.","rewrite":"It was raining. → Đặt câu hỏi có hoặc không|Was it raining?"}
  ] },
  {"level":"A2","title":"Dự định với going to","formula":"am / is / are going to + V","rule":"Dùng cho kế hoạch đã có trước lúc nói. Chia be theo chủ ngữ và giữ động từ chính ở nguyên mẫu.", sets: [
    {"example":"We are going to travel.","audio":"He is going to move.","gap":"I [am] going to rest.","error":"We is going to leave.|We are going to leave.","rewrite":"I plan to study. → Đổi plan to sang be going to|I am going to study."},
    {"example":"She is going to cook.","audio":"They are going to paint.","gap":"He is going to [join] us. (join)","error":"I is going to call.|I am going to call.","rewrite":"She plans to swim. → Đổi plan to sang be going to|She is going to swim."},
    {"example":"I am going to learn French.","audio":"It is going to rain.","gap":"They [are] going to marry.","error":"She is going to buys it.|She is going to buy it.","rewrite":"We plan to stay. → Đổi plan to sang be going to|We are going to stay."},
    {"example":"You are going to love it.","audio":"We are going to visit Rome.","gap":"She [is] going to sing.","error":"They are going play chess.|They are going to play chess.","rewrite":"They plan to sell it. → Đổi plan to sang be going to|They are going to sell it."}
  ] },
  {"level":"A2","title":"Much và many","formula":"many + danh từ đếm được số nhiều · much + không đếm được","rule":"Dùng how many để hỏi số lượng từng vật và how much để hỏi lượng chất hoặc khái niệm không đếm được.", sets: [
    {"example":"How many books do you own?","audio":"How much water do we need?","gap":"How [much] milk is left? (much/many)","error":"How much eggs are there?|How many eggs are there?","rewrite":"We do not have a lot of time. → Đổi a lot of thành much hoặc many|We do not have much time."},
    {"example":"How much rice do we need?","audio":"She has many friends.","gap":"How [many] tickets do we need? (much/many)","error":"I do not have many money.|I do not have much money.","rewrite":"He does not own a lot of books. → Đổi a lot of thành much hoặc many|He does not own many books."},
    {"example":"There are many empty seats.","audio":"How much sugar is there?","gap":"How [much] flour is left? (much/many)","error":"How many luggage is allowed?|How much luggage is allowed?","rewrite":"She does not drink a lot of tea. → Đổi a lot of thành much hoặc many|She does not drink much tea."},
    {"example":"We do not need much salt.","audio":"How many apples are left?","gap":"How [many] people came? (much/many)","error":"There are not much seats.|There are not many seats.","rewrite":"I do not get a lot of emails. → Đổi a lot of thành much hoặc many|I do not get many emails."}
  ] },
  {"level":"A2","title":"Đề xuất và lời khuyên","formula":"should + V · should not + V","rule":"Dùng should để khuyên ai làm gì. Động từ theo sau luôn ở dạng nguyên mẫu không có to.", sets: [
    {"example":"You should drink more water.","audio":"He should rest today.","gap":"She should [ask] first. (ask)","error":"He should to go now.|He should go now.","rewrite":"You ought to listen. → Dùng should thay cho ought to|You should listen."},
    {"example":"We should take a break.","audio":"They should wear helmets.","gap":"You should [wait] here. (wait)","error":"She should calls home.|She should call home.","rewrite":"He ought to apologize. → Dùng should thay cho ought to|He should apologize."},
    {"example":"I should get some sleep.","audio":"You should lock the door.","gap":"He should [see] a doctor. (see)","error":"We should to leave soon.|We should leave soon.","rewrite":"We ought to help. → Dùng should thay cho ought to|We should help."},
    {"example":"She should save money.","audio":"We should be careful.","gap":"They should [bring] lunch. (bring)","error":"You should studying more.|You should study more.","rewrite":"They ought to hurry. → Dùng should thay cho ought to|They should hurry."}
  ] },
  {"level":"A2","title":"So sánh nhất","formula":"the + tính từ ngắn-est · the most + tính từ dài","rule":"Dùng để so một đối tượng với cả nhóm. Good có dạng bất quy tắc là best.", sets: [
    {"example":"This is the tallest building.","audio":"She is the youngest child.","gap":"It is the [coldest] month. (cold)","error":"He is the most tallest boy.|He is the tallest boy.","rewrite":"Nobody here is taller than Tim. → Dùng so sánh nhất, bắt đầu bằng tên riêng|Tim is the tallest here."},
    {"example":"It was the best day.","audio":"This is the longest road.","gap":"She is the [fastest] runner. (fast)","error":"That is the goodest choice.|That is the best choice.","rewrite":"Nobody here is faster than Kim. → Dùng so sánh nhất, bắt đầu bằng tên riêng|Kim is the fastest here."},
    {"example":"This is the most expensive watch.","audio":"It is the smallest room.","gap":"This is the [most useful] tool. (useful)","error":"It is the most cheapest option.|It is the cheapest option.","rewrite":"Nobody here is older than Sue. → Dùng so sánh nhất, bắt đầu bằng tên riêng|Sue is the oldest here."},
    {"example":"May is the hottest month.","audio":"This is the busiest station.","gap":"It was the [best] meal. (good)","error":"She is the most youngest player.|She is the youngest player.","rewrite":"Nobody here is stronger than Leo. → Dùng so sánh nhất, bắt đầu bằng tên riêng|Leo is the strongest here."}
  ] },
  {"level":"B1","title":"Điều kiện loại hai","formula":"If + quá khứ đơn, would + V","rule":"Dùng cho tình huống giả định ở hiện tại hoặc tương lai. Có thể dùng were với mọi ngôi trong giả định.", sets: [
    {"example":"If I had time, I would travel.","audio":"I would help if I could.","gap":"If she [knew], she would tell us. (know)","error":"If I were rich, I will travel.|If I were rich, I would travel.","rewrite":"I would go if I had time. → Đưa mệnh đề If lên đầu|If I had time, I would go."},
    {"example":"We would walk if it were closer.","audio":"If I were you, I would wait.","gap":"If he [lived] here, we would meet often. (live)","error":"If I had wings, I would flew.|If I had wings, I would fly.","rewrite":"She would sing if you asked. → Đưa mệnh đề If lên đầu|If you asked, she would sing."},
    {"example":"I would call if I knew the number.","audio":"If we had a car, we would drive.","gap":"If I [won], I would celebrate. (win)","error":"If she knows, she would help.|If she knew, she would help.","rewrite":"We would buy it if it cost less. → Đưa mệnh đề If lên đầu|If it cost less, we would buy it."},
    {"example":"If they asked, we would agree.","audio":"He would smile if he saw you.","gap":"If I [spoke] French, I would work abroad. (speak)","error":"If I had a boat, I would sailed.|If I had a boat, I would sail.","rewrite":"He would travel if he had money. → Đưa mệnh đề If lên đầu|If he had money, he would travel."}
  ] },
  {"level":"B1","title":"Mệnh đề quan hệ","formula":"người + who · vật + which","rule":"Dùng who thay chủ ngữ chỉ người và which thay chủ ngữ chỉ vật. Tránh lặp chủ ngữ đã được thay.", sets: [
    {"example":"I know the girl who won.","audio":"This is the key which fits.","gap":"The man [who] called is here. (who/which)","error":"The girl which won is happy.|The girl who won is happy.","rewrite":"I met a boy. He sings. → Nối hai câu bằng who hoặc which, giữ thứ tự|I met a boy who sings."},
    {"example":"She has a dog which barks.","audio":"The chef who cooked dinner smiled.","gap":"The pen [which] broke was new. (who/which)","error":"I know a man who he works here.|I know a man who works here.","rewrite":"I bought a clock. It glows. → Nối hai câu bằng who hoặc which, giữ thứ tự|I bought a clock which glows."},
    {"example":"The nurse who helped me waved.","audio":"I found a phone which still works.","gap":"The woman [who] teaches us is kind. (who/which)","error":"The bus who stops here is red.|The bus which stops here is red.","rewrite":"She knows a chef. He makes sushi. → Nối hai câu bằng who hoặc which, giữ thứ tự|She knows a chef who makes sushi."},
    {"example":"We hired a guide who speaks Spanish.","audio":"I like books which teach me something.","gap":"The chair [which] collapsed was old. (who/which)","error":"The teacher who she called is absent.|The teacher who called is absent.","rewrite":"He owns a car. It runs on electricity. → Nối hai câu bằng who hoặc which, giữ thứ tự|He owns a car which runs on electricity."}
  ] },
  {"level":"B1","title":"Danh động từ","formula":"enjoy / avoid / finish / mind + V-ing","rule":"Sau các động từ này, dùng dạng ing khi nói về một hoạt động.", sets: [
    {"example":"She enjoys swimming.","audio":"We avoid driving at night.","gap":"I enjoy [reading]. (read)","error":"She finished to write.|She finished writing.","rewrite":"I like cooking. → Thay like hoặc likes bằng enjoy hoặc enjoys|I enjoy cooking."},
    {"example":"They finished packing.","audio":"Do you mind waiting?","gap":"He avoids [eating] late. (eat)","error":"I enjoy to dance.|I enjoy dancing.","rewrite":"She likes to paint. → Thay like hoặc likes bằng enjoy hoặc enjoys|She enjoys painting."},
    {"example":"I enjoy playing tennis.","audio":"He avoids making mistakes.","gap":"We finished [cleaning]. (clean)","error":"He avoids to drive.|He avoids driving.","rewrite":"They like to fish. → Thay like hoặc likes bằng enjoy hoặc enjoys|They enjoy fishing."},
    {"example":"She finished washing the dishes.","audio":"We enjoy hiking together.","gap":"Do you mind [sharing]? (share)","error":"They enjoy to travel.|They enjoy traveling.|They enjoy travelling.","rewrite":"He likes reading. → Thay like hoặc likes bằng enjoy hoặc enjoys|He enjoys reading."}
  ] },
  {"level":"B1","title":"Động từ nguyên mẫu có to","formula":"want / decide / hope / plan + to V","rule":"Khi chủ ngữ của hai hành động giống nhau, dùng to và động từ nguyên mẫu sau các động từ này.", sets: [
    {"example":"I hope to study abroad.","audio":"They decided to stay.","gap":"He wants [to learn] Spanish. (learn)","error":"I hope seeing you soon.|I hope to see you soon.","rewrite":"We want to win. → Thay want hoặc wants bằng hope hoặc hopes|We hope to win."},
    {"example":"We plan to move soon.","audio":"She wants to teach.","gap":"We decided [to leave]. (leave)","error":"He plans visit Rome.|He plans to visit Rome.","rewrite":"She wants to travel. → Thay want hoặc wants bằng hope hoặc hopes|She hopes to travel."},
    {"example":"They want to join us.","audio":"I decided to wait.","gap":"She hopes [to return] soon. (return)","error":"They want go home.|They want to go home.","rewrite":"I want to meet her. → Thay want hoặc wants bằng hope hoặc hopes|I hope to meet her."},
    {"example":"He hopes to become a pilot.","audio":"I plan to start tomorrow.","gap":"I plan [to work] abroad. (work)","error":"We decided stay home.|We decided to stay home.","rewrite":"They want to finish early. → Thay want hoặc wants bằng hope hoặc hopes|They hope to finish early."}
  ] },
  {"level":"B1","title":"Thói quen trong quá khứ","formula":"used to + V · did not use to + V","rule":"Diễn tả thói quen hoặc trạng thái trong quá khứ nay đã khác. Sau did dùng use.", sets: [
    {"example":"He used to play rugby.","audio":"We used to live nearby.","gap":"She used to [sing]. (sing)","error":"Did you used to dance?|Did you use to dance?","rewrite":"I ran daily but I no longer do. → Dùng used to, bỏ phần chỉ sự thay đổi|I used to run daily."},
    {"example":"My father used to smoke.","audio":"They used to work here.","gap":"Did he [use] to swim? (use/used)","error":"I used to played chess.|I used to play chess.","rewrite":"She lived here but she no longer does. → Dùng used to, bỏ phần chỉ sự thay đổi|She used to live here."},
    {"example":"I used to climb trees.","audio":"She used to wear glasses.","gap":"We used to [walk] home. (walk)","error":"They did not used to cook.|They did not use to cook.","rewrite":"We cycled to school but we no longer do. → Dùng used to, bỏ phần chỉ sự thay đổi|We used to cycle to school."},
    {"example":"He used to own a boat.","audio":"I used to hate carrots.","gap":"They did not [use] to argue. (use/used)","error":"He used to drives taxis.|He used to drive taxis.","rewrite":"He sang regularly but he no longer does. → Dùng used to, bỏ phần chỉ sự thay đổi|He used to sing regularly."}
  ] },
  {"level":"B1","title":"Quá khứ hoàn thành","formula":"had + V3","rule":"Dùng cho hành động xảy ra trước một mốc khác trong quá khứ. Had không thay đổi theo chủ ngữ.", sets: [
    {"example":"They had left before sunrise.","audio":"I had already eaten.","gap":"She had [gone] before noon. (go)","error":"He had saw it before.|He had seen it before.","rewrite":"We ate before Tom arrived. → Đổi mệnh đề trước before sang quá khứ hoàn thành|We had eaten before Tom arrived."},
    {"example":"She had never flown before.","audio":"We had finished by noon.","gap":"They had [taken] the bus. (take)","error":"I had wrote a note.|I had written a note.","rewrite":"She left before I called. → Đổi mệnh đề trước before sang quá khứ hoàn thành|She had left before I called."},
    {"example":"The train had already departed.","audio":"He had forgotten his wallet.","gap":"I had [read] it twice. (read)","error":"We had drank the milk.|We had drunk the milk.","rewrite":"They finished before it rained. → Đổi mệnh đề trước before sang quá khứ hoàn thành|They had finished before it rained."},
    {"example":"I had lost my ticket.","audio":"The film had already started.","gap":"We had [met] before. (meet)","error":"They had broke the lock.|They had broken the lock.","rewrite":"He slept before we landed. → Đổi mệnh đề trước before sang quá khứ hoàn thành|He had slept before we landed."}
  ] },
  {"level":"B2","title":"Câu tường thuật","formula":"said that + mệnh đề lùi thì","rule":"Khi thuật lại lời nói ở quá khứ, có thể lùi hiện tại đơn về quá khứ đơn. Đổi đại từ theo người nói.", sets: [
    {"example":"He said that he was busy.","audio":"She told me the truth.","gap":"He said he [was] tired then. (be, lùi thì)","error":"She said me she was ready.|She told me she was ready.","rewrite":"Tom said, “I am hungry.” → Tường thuật với said that và lùi thì|Tom said that he was hungry."},
    {"example":"She said she needed help.","audio":"He told us he was ill.","gap":"She [told] us the news. (said/told)","error":"He told that he was happy.|He said that he was happy.","rewrite":"Anna said, “I love music.” → Tường thuật với said that và lùi thì|Anna said that she loved music."},
    {"example":"They said they were lost.","audio":"I told him I was sorry.","gap":"They [said] that they agreed. (said/told)","error":"She told that she was late.|She said that she was late.","rewrite":"They said, “We are ready.” → Tường thuật với said that và lùi thì|They said that they were ready."},
    {"example":"He said he liked his job.","audio":"We told her we were leaving.","gap":"He [told] me his name. (said/told)","error":"They said us they were safe.|They told us they were safe.","rewrite":"Sue said, “I work here.” → Tường thuật với said that và lùi thì, đổi here thành there|Sue said that she worked there."}
  ] },
  {"level":"B2","title":"Điều ước hiện tại","formula":"wish + quá khứ đơn","rule":"Dùng quá khứ đơn sau wish để diễn tả mong muốn khác hiện tại. Dùng could thay cho can.", sets: [
    {"example":"I wish I knew the answer.","audio":"She wishes she lived closer.","gap":"I wish I [had] more time. (have)","error":"I wish I can swim.|I wish I could swim.","rewrite":"I cannot fly. → Viết điều ước ngược với hiện tại, bắt đầu bằng I wish|I wish I could fly."},
    {"example":"He wishes he could drive.","audio":"I wish I spoke Italian.","gap":"I wish I [knew] her name. (know)","error":"She wishes she has a car.|She wishes she had a car.","rewrite":"I do not speak French. → Viết điều ước ngược với hiện tại, bắt đầu bằng I wish|I wish I spoke French."},
    {"example":"We wish we had a garden.","audio":"I wish I could stay.","gap":"I wish I [lived] nearer. (live)","error":"He wishes he knows the truth.|He wishes he knew the truth.","rewrite":"I do not own a boat. → Viết điều ước ngược với hiện tại, bắt đầu bằng I wish|I wish I owned a boat."},
    {"example":"I wish I had a piano.","audio":"They wish they could help.","gap":"I wish I [could] dance. (can)","error":"We wish we have more space.|We wish we had more space.","rewrite":"I cannot skate. → Viết điều ước ngược với hiện tại, bắt đầu bằng I wish|I wish I could skate."}
  ] },
  {"level":"B2","title":"Nhượng bộ","formula":"although + mệnh đề · despite + danh từ hoặc V-ing","rule":"Trong mẫu này, sau although cần chủ ngữ và động từ. Despite đứng trước cụm danh từ hoặc dạng ing, không thêm of.", sets: [
    {"example":"Although it rained, we played.","audio":"Despite the rain, they walked.","gap":"[Although] he was tired, he ran. (Although/Despite)","error":"Despite of the fog, we drove.|Despite the fog, we drove.","rewrite":"Although she was ill, she worked. → Đổi Although thành Despite, dùng being|Despite being ill, she worked."},
    {"example":"We went out despite the cold.","audio":"Although she was busy, she called.","gap":"[Despite] the heat, we trained. (Although/Despite)","error":"Although the snow, they came.|Despite the snow, they came.","rewrite":"Although he was tired, he cooked. → Đổi Although thành Despite, dùng being|Despite being tired, he cooked."},
    {"example":"Despite feeling nervous, he spoke.","audio":"We stayed although it was late.","gap":"[Although] it was cold, we swam. (Although/Despite)","error":"Despite she was ill, she came.|Although she was ill, she came.","rewrite":"Although they were hungry, they waited. → Đổi Although thành Despite, dùng being|Despite being hungry, they waited."},
    {"example":"They won despite the odds.","audio":"Although I was afraid, I tried.","gap":"[Despite] the noise, I slept. (Although/Despite)","error":"Despite of the delay, we arrived on time.|Despite the delay, we arrived on time.","rewrite":"Although we were late, we stopped. → Đổi Although thành Despite, dùng being|Despite being late, we stopped."}
  ] }
];
extraTopics.forEach(({sets,...meta},id)=>{
  const original=window.lessons[id];
  const lesson=original||{...meta,id,example:sets[0].example};
  const rounds=original?[{...original},...sets]:sets;
  lesson.questions=rounds.flatMap((round,n)=>['order','gap','error','rewrite','audio'].map(k=>{
    const key=id+'-'+k+(n?'-'+n:'');
    const source=round[k==='order'?'example':k];
    let question='',answers=[];
    if(k==='gap'){
      question=source.replace(/\[(.+?)\]/,(_,word)=>{answers.push(word);return '____'});
    }else if(k==='error'||k==='rewrite'){
      [question,...answers]=source.split('|');
    }else answers=[source];
    return {key,k,question,answers};
  }));
  if(!original)window.lessons.push(lesson);
});
